const { exactStartupNamePattern } = require("./startupDiscovery");

const SCORE_WEIGHTS = Object.freeze({
  skills: 35,
  interests: 20,
  education: 15,
  experience: 20,
  industry: 10
});

const ALIASES = new Map([
  ["js", "javascript"],
  ["javascript", "javascript"],
  ["node", "nodejs"],
  ["node js", "nodejs"],
  ["nodejs", "nodejs"],
  ["react", "reactjs"],
  ["react js", "reactjs"],
  ["reactjs", "reactjs"],
  ["front end", "frontend"],
  ["front-end", "frontend"],
  ["frontend", "frontend"],
  ["back end", "backend"],
  ["back-end", "backend"],
  ["backend", "backend"],
  ["e commerce", "ecommerce"],
  ["e-commerce", "ecommerce"],
  ["ecommerce", "ecommerce"],
  ["full stack", "fullstack"],
  ["full-stack", "fullstack"],
  ["fullstack", "fullstack"],
  ["ml", "machine learning"],
  ["ai", "artificial intelligence"]
]);

const INDUSTRIES = [
  {
    name: "Fintech",
    aliases: ["fintech", "financial technology", "finance technology", "banking technology", "financial services", "finance", "banking", "payments"],
    signals: ["fintech", "finance", "financial services", "banking", "payments", "payment processing", "lending", "insurance", "investing", "financial inclusion", "backend", "backend development", "software development", "javascript", "nodejs", "python", "sql", "data analysis", "cybersecurity", "blockchain"]
  },
  {
    name: "E-commerce",
    aliases: ["ecommerce", "e commerce", "online retail", "retail technology", "e retail", "retail"],
    signals: ["ecommerce", "retail", "online shopping", "frontend", "frontend development", "web development", "fullstack", "full stack development", "product development", "reactjs", "javascript", "nodejs", "user experience", "supply chain"]
  },
  {
    name: "SaaS",
    aliases: ["saas", "software as a service", "cloud software"],
    signals: ["saas", "cloud computing", "frontend", "frontend development", "backend", "backend development", "web development", "fullstack", "software development", "product development", "javascript", "nodejs", "reactjs", "python", "aws", "devops"]
  },
  {
    name: "HealthTech",
    aliases: ["healthtech", "health tech", "healthcare technology", "digital health", "healthcare"],
    signals: ["healthtech", "healthcare", "health", "medicine", "medical technology", "biomedical", "public health", "health informatics", "clinical research", "patient care", "data science", "machine learning", "python", "software development", "cybersecurity"]
  },
  {
    name: "EdTech",
    aliases: ["edtech", "education technology", "educational technology", "e learning", "elearning", "education"],
    signals: ["edtech", "education", "learning", "teaching", "e-learning", "curriculum", "instructional design", "learning design", "frontend", "web development", "reactjs", "javascript", "product development", "accessibility"]
  },
  {
    name: "Logistics",
    aliases: ["logistics", "supply chain", "transportation", "freight technology", "logistics technology"],
    signals: ["logistics", "supply chain", "transportation", "freight", "fleet management", "warehouse", "route optimization", "operations research", "data analysis", "software development", "backend", "python", "iot"]
  },
  {
    name: "Artificial Intelligence",
    aliases: ["ai", "artificial intelligence", "machine learning", "generative ai"],
    signals: ["artificial intelligence", "machine learning", "data science", "deep learning", "natural language processing", "computer vision", "python", "statistics", "data engineering", "generative ai"]
  },
  {
    name: "ClimateTech",
    aliases: ["climatetech", "climate tech", "clean technology", "cleantech", "renewable energy", "sustainability"],
    signals: ["climate", "climatetech", "clean energy", "renewable energy", "sustainability", "environment", "energy systems", "solar", "wind energy", "battery technology", "data analysis", "iot"]
  },
  {
    name: "Agritech",
    aliases: ["agritech", "agri tech", "agriculture technology", "agricultural technology"],
    signals: ["agritech", "agriculture", "farming", "food systems", "precision agriculture", "crop science", "iot", "remote sensing", "data science", "machine learning", "supply chain"]
  },
  {
    name: "Cybersecurity",
    aliases: ["cybersecurity", "cyber security", "information security", "infosec"],
    signals: ["cybersecurity", "information security", "network security", "application security", "cloud security", "cryptography", "penetration testing", "backend", "python", "cloud computing"]
  },
  {
    name: "Mobility",
    aliases: ["mobility", "automotive technology", "electric vehicles", "ev technology", "transport tech"],
    signals: ["mobility", "electric vehicles", "automotive", "transportation", "fleet management", "iot", "embedded systems", "robotics", "battery technology", "route optimization"]
  },
  {
    name: "Biotechnology",
    aliases: ["biotechnology", "biotech", "life sciences"],
    signals: ["biotechnology", "biotech", "life sciences", "molecular biology", "genomics", "bioinformatics", "biomedical", "chemistry", "data science", "machine learning"]
  }
];

const cleanText = value => String(value ?? "")
  .toLowerCase()
  .replace(/\.(?=\s|$)/g, " ")
  .replace(/[^a-z0-9+#-]+/g, " ")
  .replace(/\s+/g, " ")
  .trim();

const canonicalize = value => {
  const cleaned = cleanText(value)
    .replace(/\be[\s-]?commerce\b/g, "ecommerce")
    .replace(/\bfront[\s-]?end\b/g, "frontend")
    .replace(/\bback[\s-]?end\b/g, "backend")
    .replace(/\bfull[\s-]?stack\b/g, "fullstack")
    .replace(/\bnode(?:\s+js)?\b/g, "nodejs")
    .replace(/\breact(?:\s+js)?\b/g, "reactjs")
    .replace(/\bjs\b/g, "javascript")
    .replace(/\bml\b/g, "machine learning")
    .replace(/\bai\b/g, "artificial intelligence");
  if (!cleaned) return "";
  return ALIASES.get(cleaned) || cleaned;
};

const list = value => Array.isArray(value)
  ? value.map(item => typeof item === "string" ? item.trim() : "").filter(Boolean)
  : [];

const profileEducation = profile => (Array.isArray(profile.education) ? profile.education : [])
  .flatMap(item => typeof item === "string"
    ? [item]
    : [item?.degree, item?.field, item?.institution, item?.graduationYear, item?.details])
  .map(value => String(value ?? "").trim())
  .filter(Boolean);

const profileExperience = profile => (Array.isArray(profile.experience) ? profile.experience : [])
  .flatMap(item => typeof item === "string"
    ? [item]
    : [item?.role, item?.company, item?.description, item?.duration])
  .map(value => String(value ?? "").trim())
  .filter(Boolean);

const uniqueByCanonical = values => {
  const seen = new Set();
  return values.filter(value => {
    const key = canonicalize(value);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const phraseOccurs = (haystack, needle) => {
  const source = canonicalize(haystack);
  const target = canonicalize(needle);
  if (!source || !target) return false;
  if (source === target) return true;
  if (target.length < 4) return false;
  return (` ${source} `).includes(` ${target} `);
};

const matchDocumented = (profileValues, founderValues, category) => {
  const founderItems = uniqueByCanonical(founderValues);
  const matches = [];
  for (const profileValue of uniqueByCanonical(profileValues)) {
    const founderValue = founderItems.find(value =>
      canonicalize(value) === canonicalize(profileValue) ||
      (category === "education" || category === "experience") &&
      (phraseOccurs(value, profileValue) || phraseOccurs(profileValue, value))
    );
    if (founderValue) {
      matches.push({
        profileValue,
        founderValue,
        evidence: `Profile ${category}: “${profileValue}”; founder record ${category}: “${founderValue}”.`
      });
    }
  }
  return matches;
};

const findIndustry = value => {
  const normalized = canonicalize(value);
  if (!normalized) return null;
  return INDUSTRIES.find(industry => industry.aliases.some(alias =>
    canonicalize(alias) === normalized || phraseOccurs(normalized, alias) || phraseOccurs(alias, normalized)
  )) || null;
};

const createIndustryMatches = (industryValue, profileSignals) => {
  const industry = findIndustry(industryValue);
  if (!industry) return [];
  return uniqueByCanonical(profileSignals)
    .filter(signal => industry.signals.some(related =>
      canonicalize(signal) === canonicalize(related) ||
      phraseOccurs(signal, related) || phraseOccurs(related, signal)
    ))
    .map(profileSignal => ({
      industry: industry.name,
      founderIndustry: industryValue,
      profileSignal,
      evidence: `Inferred from the company’s listed industry (${industryValue}) and your profile signal (“${profileSignal}”). This does not establish a founder skill.`
    }));
};

const scoreFounder = (profile, founder) => {
  const profileFields = {
    skills: uniqueByCanonical(list(profile.skills)),
    interests: uniqueByCanonical(list(profile.interests)),
    education: uniqueByCanonical(profileEducation(profile)),
    experience: uniqueByCanonical(profileExperience(profile))
  };
  const founderFields = {
    skills: uniqueByCanonical(list(founder.skills)),
    interests: uniqueByCanonical(list(founder.interests)),
    education: uniqueByCanonical(list(founder.education)),
    experience: uniqueByCanonical(list(founder.experience))
  };

  const documentedMatches = {
    skills: matchDocumented(profileFields.skills, founderFields.skills, "skills"),
    interests: matchDocumented(profileFields.interests, founderFields.interests, "interests"),
    education: matchDocumented(profileFields.education, founderFields.education, "education"),
    experience: matchDocumented(profileFields.experience, founderFields.experience, "experience")
  };

  const profileSignals = [...profileFields.skills, ...profileFields.interests];
  const industryMatches = createIndustryMatches(founder.industry, profileSignals);

  const dimensions = {};
  let score = 0;
  for (const field of Object.keys(SCORE_WEIGHTS).filter(key => key !== "industry")) {
    const profileValues = profileFields[field];
    const founderValues = founderFields[field];
    const available = profileValues.length > 0 && founderValues.length > 0;
    const points = available
      ? Math.round(SCORE_WEIGHTS[field] * documentedMatches[field].length / profileValues.length)
      : 0;
    score += points;
    dimensions[field] = {
      points,
      maxPoints: SCORE_WEIGHTS[field],
      available,
      profileItems: profileValues.length,
      founderItems: founderValues.length,
      matchedItems: documentedMatches[field].length
    };
  }

  const industryAvailable = Boolean(String(founder.industry || "").trim() && profileSignals.length);
  const industrySignals = uniqueByCanonical(industryMatches.map(item => item.profileSignal));
  const industryPoints = industryAvailable
    ? Math.round(SCORE_WEIGHTS.industry * industrySignals.length / uniqueByCanonical(profileSignals).length)
    : 0;
  score += industryPoints;
  dimensions.industry = {
    points: industryPoints,
    maxPoints: SCORE_WEIGHTS.industry,
    available: industryAvailable,
    profileItems: uniqueByCanonical(profileSignals).length,
    founderItems: String(founder.industry || "").trim() ? 1 : 0,
    matchedItems: industrySignals.length
  };

  const missingFounderFields = Object.entries({
    skills: founderFields.skills,
    interests: founderFields.interests,
    education: founderFields.education,
    experience: founderFields.experience,
    industry: String(founder.industry || "").trim()
  }).filter(([, value]) => Array.isArray(value) ? value.length === 0 : !value)
    .map(([field]) => field);
  const missingProfileFields = Object.entries(profileFields)
    .filter(([, values]) => values.length === 0)
    .map(([field]) => field);

  const documentedEvidence = Object.values(documentedMatches).flat();
  const inferredEvidence = industryMatches;
  const matchType = documentedEvidence.length && inferredEvidence.length
    ? "mixed"
    : documentedEvidence.length
      ? "documented"
      : inferredEvidence.length
        ? "inferred"
        : Object.values(founderFields).some(values => values.length) || founder.industry
          ? "no_match"
          : "unavailable";

  return {
    score,
    maxScore: 100,
    matchType,
    matchedSkills: documentedMatches.skills,
    matchedInterests: documentedMatches.interests,
    matchedEducation: documentedMatches.education,
    matchedExperience: documentedMatches.experience,
    industryMatches,
    evidence: [
      ...documentedEvidence.map(item => ({ type: "documented", ...item })),
      ...inferredEvidence.map(item => ({ type: "inferred", ...item }))
    ],
    scoreBreakdown: dimensions,
    dataCoverage: {
      founder: {
        fields: {
          skills: founderFields.skills.length > 0,
          interests: founderFields.interests.length > 0,
          education: founderFields.education.length > 0,
          experience: founderFields.experience.length > 0,
          industry: Boolean(String(founder.industry || "").trim())
        },
        availableFields: 5 - missingFounderFields.length,
        totalFields: 5,
        percentage: Math.round((5 - missingFounderFields.length) / 5 * 100),
        missingFields: missingFounderFields
      },
      profile: {
        fields: Object.fromEntries(Object.entries(profileFields).map(([field, values]) => [field, values.length > 0])),
        availableFields: 4 - missingProfileFields.length,
        totalFields: 4,
        percentage: Math.round((4 - missingProfileFields.length) / 4 * 100),
        missingFields: missingProfileFields
      }
    }
  };
};

const rankFounders = (profile, founders) => founders
  .map(founder => ({ founder, ...scoreFounder(profile, founder) }))
  .sort((a, b) => b.score - a.score ||
    b.dataCoverage.founder.percentage - a.dataCoverage.founder.percentage ||
    String(a.founder.founderName || "").localeCompare(String(b.founder.founderName || "")));

module.exports = { SCORE_WEIGHTS, canonicalize, exactStartupNamePattern, findIndustry, scoreFounder, rankFounders };
