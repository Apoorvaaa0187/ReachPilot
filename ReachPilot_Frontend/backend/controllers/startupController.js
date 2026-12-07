const Startup = require("../models/Startup");
const Founder = require("../models/Founder");
const {
  buildStartupQuery,
  exactStartupNamePattern,
  filterFoundersForStartup,
  getStartupPagePlan
} = require("../services/startupDiscovery");

const getStartups = async (req, res) => {
  try {
    const query = buildStartupQuery(req.query);
    const currentPage = Math.max(1, Number.parseInt(queryValue(req.query.page), 10) || 1);
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(queryValue(req.query.limit), 10) || 20));
    const total = await Startup.countDocuments(query.filter);
    const exactCount = query.exactFilter
      ? await Startup.countDocuments(query.exactFilter)
      : 0;
    const plan = getStartupPagePlan(currentPage, pageSize, exactCount);
    const sort = { startupName: 1, _id: 1 };
    const projection = "startupName website detailUrl country state city industries sectors stages ideaBrief dippNumber listedDate source sourceType datasetSnapshot";

    const exactStartups = plan.exactLimit > 0
      ? await Startup.find(query.exactFilter)
          .select(projection)
          .sort(sort)
          .skip(plan.exactSkip)
          .limit(plan.exactLimit)
          .lean()
      : [];

    const partialFilter = query.partialFilter || query.filter;
    const partialStartups = plan.partialLimit > 0
      ? await Startup.find(partialFilter)
          .select(projection)
          .sort(sort)
          .skip(plan.partialSkip)
          .limit(plan.partialLimit)
          .lean()
      : [];

    const startups = [...exactStartups, ...partialStartups];
    const totalPages = Math.ceil(total / pageSize);

    return res.status(200).json({
      success: true,
      data: startups,
      pagination: {
        total,
        page: currentPage,
        limit: pageSize,
        totalPages,
        hasNextPage: currentPage < totalPages,
        hasPreviousPage: currentPage > 1
      },
      search: {
        query: query.search || null,
        exactNameMatches: exactCount
      }
    });
  } catch (error) {
    console.error("Startup search error:", error);
    return res.status(500).json({ success: false, message: "Unable to fetch startups" });
  }
};

const queryValue = value => typeof value === "string" ? value : "";

const getStartupFilters = async (req, res) => {
  try {
    const [states, industries, sectors, stages] = await Promise.all([
      Startup.distinct("state"),
      Startup.distinct("industries"),
      Startup.distinct("sectors"),
      Startup.distinct("stages")
    ]);

    return res.status(200).json({
      success: true,
      data: {
        states: states.filter(Boolean).sort(),
        industries: industries.filter(Boolean).sort(),
        sectors: sectors.filter(Boolean).sort(),
        stages: stages.filter(Boolean).sort()
      }
    });
  } catch (error) {
    console.error("Startup filters error:", error);
    return res.status(500).json({ success: false, message: "Unable to fetch startup filters" });
  }
};

const getStartupById = async (req, res) => {
  try {
    const startup = await Startup.findById(req.params.id).lean();
    if (!startup) {
      return res.status(404).json({ success: false, message: "Startup not found" });
    }
    return res.status(200).json({ success: true, data: startup });
  } catch (error) {
    return res.status(400).json({ success: false, message: "Invalid startup ID" });
  }
};

const getStartupFounders = async (req, res) => {
  try {
    const startup = await Startup.findById(req.params.id).lean();
    if (!startup) {
      return res.status(404).json({ success: false, message: "Startup not found" });
    }

    const candidates = await Founder.find({
      startupName: exactStartupNamePattern(startup.startupName)
    }).lean();
    // Defensive normalized equality ensures a similar company can never leak into this response.
    const founders = filterFoundersForStartup(candidates, startup.startupName);

    return res.json({
      success: true,
      startup: startup.startupName,
      count: founders.length,
      founders: founders.map(founder => ({
        _id: founder._id,
        founderName: founder.founderName,
        designation: founder.designation,
        startupName: founder.startupName,
        industry: founder.industry,
        linkedinUrl: founder.linkedinUrl,
        email: ["verified", "provider_reported"].includes(founder.emailStatus) ? founder.email : "",
        emailStatus: founder.emailStatus || "unknown",
        emailSourceUrl: founder.emailSourceUrl || "",
        emailVerifiedAt: founder.emailVerifiedAt || null,
        emailVerificationMethod: founder.emailVerificationMethod || "",
        source: founder.source,
        sourceUrl: founder.sourceUrl
      }))
    });
  } catch (error) {
    console.error("Startup founder lookup error:", error);
    return res.status(500).json({ success: false, message: "Unable to fetch founders for this startup" });
  }
};

module.exports = {
  getStartups,
  getStartupFilters,
  getStartupById,
  getStartupFounders
};
