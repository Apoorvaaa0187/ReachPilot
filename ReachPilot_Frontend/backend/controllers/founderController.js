
const Founder = require("../models/Founder");
const Profile = require("../models/Profile");

// Get all founders
const getFounders = async (req, res) => {
  try {
    const founders = await Founder.find().sort({ createdAt: -1 });
    res.json({ success: true, founders });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Rank founders against the authenticated user's profile
const getMatches = async (req, res) => {
  try {
    const profile = await Profile.findOne({ user: req.user._id });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Please complete your profile first."
      });
    }

    const founders = await Founder.find();

    const userSkills = (profile.skills || []).map(s => s.toLowerCase());
    const userInterests = (profile.interests || []).map(s => s.toLowerCase());
    const userEducation = (profile.education || [])
      .map(e => `${e.degree || ""} ${e.field || ""}`.toLowerCase());

    const matches = founders.map(founder => {
      const founderSkills = (founder.skills || []).map(s => s.toLowerCase());
      const founderInterests = (founder.interests || []).map(s => s.toLowerCase());

      const matchedSkills = founderSkills.filter(s =>
        userSkills.some(us => us.includes(s) || s.includes(us))
      );

      const matchedInterests = founderInterests.filter(i =>
        userInterests.some(ui => ui.includes(i) || i.includes(ui))
      );

      const educationMatch = userEducation.some(e =>
        e.includes("computer science") || e.includes("engineering")
      );

      const score = Math.min(
        100,
        matchedSkills.length * 15 +
        matchedInterests.length * 20 +
        (educationMatch ? 10 : 0)
      );

      const reasons = [];
      if (matchedSkills.length) {
        reasons.push(`Relevant skills: ${matchedSkills.join(", ")}`);
      }
      if (matchedInterests.length) {
        reasons.push(`Shared interests: ${matchedInterests.join(", ")}`);
      }
      if (educationMatch) {
        reasons.push("Your educational background is relevant");
      }

      return {
        founder,
        score,
        matchedSkills,
        matchedInterests,
        reasons
      };
    });

    matches.sort((a, b) => b.score - a.score);

    res.json({ success: true, matches });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = { getFounders, getMatches };
