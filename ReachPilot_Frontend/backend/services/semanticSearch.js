const crypto = require("crypto");

const MODEL_ID = "Xenova/all-MiniLM-L6-v2";
const MAX_TEXT_LENGTH = 3000;
const MAX_CACHED_FOUNDER_VECTORS = 2000;
const EMBEDDING_BATCH_SIZE = 8;
const founderVectorCache = new Map();
let pipelinePromise;

class SemanticSearchError extends Error {
  constructor(message) {
    super(message);
    this.name = "SemanticSearchError";
  }
}

const asValues = value => Array.isArray(value)
  ? value.flatMap(item => {
      if (typeof item === "string") return [item];
      if (item && typeof item === "object") return Object.values(item);
      return [];
    })
  : [];

const clean = values => values
  .map(value => String(value ?? "").replace(/\s+/g, " ").trim())
  .filter(Boolean);

const profileText = profile => clean([
  profile.headline,
  ...asValues(profile.skills),
  ...asValues(profile.interests),
  ...asValues(profile.education),
  ...asValues(profile.experience)
]).join(". ").slice(0, MAX_TEXT_LENGTH);

const founderText = founder => clean([
  founder.founderName,
  founder.designation,
  founder.startupName,
  founder.industry,
  founder.description,
  founder.location,
  ...asValues(founder.skills),
  ...asValues(founder.interests),
  ...asValues(founder.education),
  ...asValues(founder.experience)
]).join(". ").slice(0, MAX_TEXT_LENGTH);

const loadEmbedder = async () => {
  if (!pipelinePromise) {
    pipelinePromise = import("@huggingface/transformers")
      .then(({ pipeline }) => pipeline("feature-extraction", MODEL_ID));
  }
  return pipelinePromise;
};

const embedText = async text => {
  const input = String(text ?? "").trim().slice(0, MAX_TEXT_LENGTH);
  if (!input) throw new SemanticSearchError("Add skills, interests, education or experience to your saved profile first.");

  try {
    const embedder = await loadEmbedder();
    const tensor = await embedder(input, { pooling: "mean", normalize: true });
    const vector = Array.from(tensor.data, Number);
    if (!vector.length || vector.some(value => !Number.isFinite(value))) {
      throw new Error("The embedding model returned an invalid vector.");
    }
    return vector;
  } catch (error) {
    if (error instanceof SemanticSearchError) throw error;
    pipelinePromise = null;
    throw new SemanticSearchError(
      "The local semantic model could not load. Check the server connection and retry; profile-score sorting is still available."
    );
  }
};

const vectorKey = (founder, text) => {
  const id = String(founder._id || founder.id || founder.founderName || "founder");
  const hash = crypto.createHash("sha1").update(text).digest("hex");
  return `${id}:${hash}`;
};

const cosineSimilarity = (left, right) => {
  if (!left.length || left.length !== right.length) return 0;
  let product = 0;
  for (let index = 0; index < left.length; index++) product += left[index] * right[index];
  return Math.max(-1, Math.min(1, product));
};

const rememberVector = (key, vector) => {
  founderVectorCache.delete(key);
  founderVectorCache.set(key, vector);
  while (founderVectorCache.size > MAX_CACHED_FOUNDER_VECTORS) {
    founderVectorCache.delete(founderVectorCache.keys().next().value);
  }
};

const rankBySemanticSimilarity = async (profile, matches, embed = embedText) => {
  const queryText = profileText(profile);
  if (!queryText) {
    throw new SemanticSearchError("Add skills, interests, education or experience to your saved profile first.");
  }
  const queryVector = await embed(queryText);
  const ranked = [];
  for (let start = 0; start < matches.length; start += EMBEDDING_BATCH_SIZE) {
    const batch = matches.slice(start, start + EMBEDDING_BATCH_SIZE);
    const batchResults = await Promise.all(batch.map(async match => {
      const text = founderText(match.founder);
      if (!text) return { ...match, semanticSimilarity: 0 };

      const key = vectorKey(match.founder, text);
      let vector = founderVectorCache.get(key);
      if (!vector) {
        vector = await embed(text);
        rememberVector(key, vector);
      } else {
        // Refresh LRU order for frequently viewed founders.
        rememberVector(key, vector);
      }

      return {
        ...match,
        semanticSimilarity: Number(cosineSimilarity(queryVector, vector).toFixed(4))
      };
    }));
    ranked.push(...batchResults);
  }

  return ranked.sort((left, right) =>
    right.semanticSimilarity - left.semanticSimilarity ||
    right.score - left.score ||
    right.dataCoverage.founder.percentage - left.dataCoverage.founder.percentage ||
    String(left.founder.founderName || "").localeCompare(String(right.founder.founderName || ""))
  );
};

module.exports = {
  MODEL_ID,
  SemanticSearchError,
  profileText,
  founderText,
  cosineSimilarity,
  rankBySemanticSimilarity
};
