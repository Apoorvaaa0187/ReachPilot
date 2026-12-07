const asText = value => typeof value === "string" ? value.trim() : "";

const escapeRegex = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Fold Unicode compatibility forms and whitespace while retaining punctuation,
// so genuinely different names such as "Razorpod" and "Razorpod Labs" stay distinct.
const normalizeCompanyName = value => String(value ?? "")
  .normalize("NFKC")
  .trim()
  .replace(/\s+/g, " ")
  .toLowerCase();

const exactStartupNamePattern = value => {
  const normalized = normalizeCompanyName(value);
  if (!normalized) return /$a/;
  const words = normalized.split(" ").map(escapeRegex);
  return new RegExp(`^\\s*${words.join("\\s+")}\\s*$`, "i");
};

const buildStartupQuery = ({ q, state, city, industry, sector, stage }) => {
  const search = asText(q);
  const filter = {};

  if (search) {
    const partial = new RegExp(escapeRegex(search), "i");
    filter.$or = [
      { startupName: partial },
      { ideaBrief: partial },
      { industries: partial },
      { sectors: partial }
    ];
  }

  if (asText(state)) filter.state = exactStartupNamePattern(state);
  if (asText(city)) filter.city = exactStartupNamePattern(city);
  if (asText(industry)) filter.industries = new RegExp(escapeRegex(asText(industry)), "i");
  if (asText(sector)) filter.sectors = new RegExp(escapeRegex(asText(sector)), "i");
  if (asText(stage)) filter.stages = new RegExp(escapeRegex(asText(stage)), "i");

  const exactFilter = search
    ? { ...filter, startupName: exactStartupNamePattern(search) }
    : null;
  const partialFilter = search
    ? { ...filter, startupName: { $not: exactStartupNamePattern(search) } }
    : null;

  return { filter, exactFilter, partialFilter, search };
};

const getStartupPagePlan = (page, pageSize, exactCount) => {
  const offset = (page - 1) * pageSize;
  const exactSkip = Math.min(offset, exactCount);
  const exactLimit = Math.max(0, Math.min(pageSize, exactCount - offset));
  const partialSkip = Math.max(0, offset - exactCount);
  const partialLimit = pageSize - exactLimit;
  return { exactSkip, exactLimit, partialSkip, partialLimit };
};

const filterFoundersForStartup = (founders, startupName) => {
  const selectedName = normalizeCompanyName(startupName);
  if (!selectedName) return [];
  return founders.filter(founder => normalizeCompanyName(founder.startupName) === selectedName);
};

module.exports = {
  asText,
  escapeRegex,
  normalizeCompanyName,
  exactStartupNamePattern,
  buildStartupQuery,
  getStartupPagePlan,
  filterFoundersForStartup
};
