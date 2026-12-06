
const Startup = require("../models/Startup");
const Founder = require("../models/Founder");
// Escape special regex characters so search input is treated as text.
const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/startups
const getStartups = async (req, res) => {
  try {
    const {
      q = "",
      state = "",
      city = "",
      industry = "",
      sector = "",
      stage = "",
      page = 1,
      limit = 20
    } = req.query;

    const currentPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const pageSize = Math.min(
      100,
      Math.max(1, Number.parseInt(limit, 10) || 20)
    );

    const filter = {};

    if (q.trim()) {
      const search = new RegExp(escapeRegex(q.trim()), "i");
      filter.$or = [
        { startupName: search },
        { ideaBrief: search },
        { industries: search },
        { sectors: search }
      ];
    }

    if (state.trim()) {
      filter.state = new RegExp(`^${escapeRegex(state.trim())}$`, "i");
    }

    if (city.trim()) {
      filter.city = new RegExp(`^${escapeRegex(city.trim())}$`, "i");
    }

    if (industry.trim()) {
      filter.industries = new RegExp(escapeRegex(industry.trim()), "i");
    }

    if (sector.trim()) {
      filter.sectors = new RegExp(escapeRegex(sector.trim()), "i");
    }

    if (stage.trim()) {
      filter.stages = new RegExp(escapeRegex(stage.trim()), "i");
    }

    const [startups, total] = await Promise.all([
      Startup.find(filter)
        .select(
          "startupName website detailUrl country state city industries sectors stages ideaBrief dippNumber listedDate source sourceType datasetSnapshot"
        )
        .sort({ startupName: 1 })
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize)
        .lean(),

      Startup.countDocuments(filter)
    ]);

    res.status(200).json({
      success: true,
      data: startups,
      pagination: {
        total,
        page: currentPage,
        limit: pageSize,
        totalPages: Math.ceil(total / pageSize),
        hasNextPage: currentPage * pageSize < total,
        hasPreviousPage: currentPage > 1
      }
    });
  } catch (error) {
    console.error("Startup search error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to fetch startups"
    });
  }
};

// GET /api/startups/filters
const getStartupFilters = async (req, res) => {
  try {
    const [states, industries, sectors, stages] = await Promise.all([
      Startup.distinct("state"),
      Startup.distinct("industries"),
      Startup.distinct("sectors"),
      Startup.distinct("stages")
    ]);

    res.status(200).json({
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
    res.status(500).json({
      success: false,
      message: "Unable to fetch startup filters"
    });
  }
};

// GET /api/startups/:id
const getStartupById = async (req, res) => {
  try {
    const startup = await Startup.findById(req.params.id).lean();

    if (!startup) {
      return res.status(404).json({
        success: false,
        message: "Startup not found"
      });
    }

    res.status(200).json({
      success: true,
      data: startup
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Invalid startup ID"
    });
  }
};
// Find founders associated with a startup
const getStartupFounders = async (req, res) => {
  try {
    const startup = await Startup.findById(req.params.id);

    if (!startup) {
      return res.status(404).json({
        success: false,
        message: "Startup not found"
      });
    }

    const escapedName = startup.startupName.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const founders = await Founder.find({
      startupName: {
        $regex: `^${escapedName}$`,
        $options: "i"
      }
    });

    res.json({
      success: true,
      startup: startup.startupName,
      count: founders.length,
      founders: founders.map(founder => ({
        _id: founder._id,
        founderName: founder.founderName,
        designation: founder.designation,
        startupName: founder.startupName,
        linkedinUrl: founder.linkedinUrl,
        email: founder.emailStatus === "verified"
          ? founder.email
          : "",
        emailStatus: founder.emailStatus,
        source: founder.source,
        sourceUrl: founder.sourceUrl
      }))
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
module.exports = {
  getStartups,
  getStartupFilters,
  getStartupById,
  getStartupFounders
};
