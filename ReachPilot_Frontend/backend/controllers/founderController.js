const Founder = require("../models/Founder");
const Profile = require("../models/Profile");
const { SCORE_WEIGHTS, exactStartupNamePattern, rankFounders } = require("../services/founderMatching");
const escapeRegex = value => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getFounders = async (req, res) => {
  try {
    const founders = await Founder.find().sort({ createdAt: -1 }).lean();
    const publicFounders = founders.map(founder => ({
      ...founder,
      email: founder.emailStatus === "verified" ? founder.email : ""
    }));
    return res.json({ success: true, founders: publicFounders });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Unable to fetch founders. Please try again." });
  }
};

const getMatches = async (req, res) => {
  try {
    const profile = await Profile.findOne({ user: req.user._id }).lean();

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Please save your profile before looking for founder matches."
      });
    }

    const filter = {};
    const startupName = String(req.query.startupName || "").trim();
    const industry = String(req.query.industry || "").trim();
    const designation = String(req.query.designation || "").trim();

    // Anchor the startup filter: similarly named companies must never be mixed in.
    if (startupName) {
      filter.startupName = exactStartupNamePattern(startupName);
    }
    if (industry) filter.industry = new RegExp(escapeRegex(industry), "i");
    if (designation) filter.designation = new RegExp(escapeRegex(designation), "i");

    const founders = await Founder.find(filter).lean();
    const matches = rankFounders(profile, founders);

    return res.json({
      success: true,
      matches: matches.map(match => ({
        ...match,
        founder: {
          ...match.founder,
          email: ["verified", "provider_reported"].includes(match.founder.emailStatus) ? match.founder.email : ""
        }
      })),
      count: matches.length,
      scoring: {
        maxScore: 100,
        weights: {
          ...SCORE_WEIGHTS,
          inferredIndustry: SCORE_WEIGHTS.industry
        },
        note: "Points are never reweighted when profile or founder data is missing. Industry relevance is inferred from the company industry and your profile signals; it is not a claim about the founder's personal skills."
      },
      filters: {
        startupName: startupName || null,
        industry: industry || null,
        designation: designation || null
      }
    });
  } catch (error) {
    console.error("Founder matching error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to calculate founder matches. Please try again."
    });
  }
};

module.exports = { getFounders, getMatches };
