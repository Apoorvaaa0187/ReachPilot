
const Founder = require("../models/Founder");
const Profile = require("../models/Profile");

// Normalize text for consistent matching
const normalize = (value = "") =>
  String(value)
    .toLowerCase()
    .replace(/[^a-z0-9+#. ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const toArray = (values) =>
  (Array.isArray(values) ? values : [])
    .map(normalize)
    .filter(Boolean);

// Check whether two terms are meaningfully related
const isRelated = (a, b) => {
  if (!a || !b) return false;

  if (a === b) return true;

  // Avoid matching very short words
  if (Math.min(a.length, b.length) < 4) return false;

  return a.includes(b) || b.includes(a);
};

const getOverlap = (userValues, founderValues) => {
  const matched = founderValues.filter(founderValue =>
    userValues.some(userValue =>
      isRelated(userValue, founderValue)
    )
  );

  return [...new Set(matched)];
};

// Get all founders
const getFounders = async (req, res) => {
  try {
    const founders = await Founder.find().sort({ createdAt: -1 });

    res.json({ success: true, founders });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Rank founders against authenticated user's profile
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

    const userSkills = toArray(profile.skills);
    const userInterests = toArray(profile.interests);

    const userEducation = toArray(
      (profile.education || []).flatMap(e => [
        e.degree,
        e.field,
        e.institution
      ])
    );

    const userExperience = toArray(profile.experience);

    const matches = founders.map(founder => {
      const founderSkills = toArray(founder.skills);
      const founderInterests = toArray(founder.interests);
      const founderIndustry = normalize(founder.industry);
      const founderDescription = normalize(founder.description);
      const founderRole = normalize(founder.designation);

      const matchedSkills = getOverlap(userSkills, founderSkills);

      const matchedInterests = getOverlap(
        userInterests,
        [...founderInterests, founderIndustry]
      );

      const matchedEducation = userEducation.filter(education =>
        [founderIndustry, founderDescription, founderRole]
          .some(value => isRelated(education, value))
      );

      const matchedExperience = userExperience.filter(experience =>
        [founderIndustry, founderDescription, founderRole]
          .some(value => isRelated(experience, value))
      );

      const skillScore = founderSkills.length
        ? (matchedSkills.length / founderSkills.length) * 50
        : 0;

      const interestScore = (founderInterests.length || founderIndustry)
        ? (
            matchedInterests.length /
            (founderInterests.length + (founderIndustry ? 1 : 0))
          ) * 25
        : 0;

      const educationScore = founderIndustry
        ? (matchedEducation.length > 0 ? 15 : 0)
        : 0;

      const experienceScore = founderIndustry
        ? (matchedExperience.length > 0 ? 10 : 0)
        : 0;

      const availableWeight =
        (founderSkills.length ? 50 : 0) +
        (founderInterests.length || founderIndustry ? 25 : 0) +
        (founderIndustry ? 15 : 0) +
        (founderIndustry ? 10 : 0);

      const rawScore =
        skillScore +
        interestScore +
        educationScore +
        experienceScore;

      const score = availableWeight
        ? Math.round((rawScore / availableWeight) * 100)
        : 0;

      const reasons = [];

      if (matchedSkills.length) {
        reasons.push(
          `Skill overlap: ${matchedSkills.join(", ")}`
        );
      }

      if (matchedInterests.length) {
        reasons.push(
          `Relevant interests: ${matchedInterests.join(", ")}`
        );
      }

      if (matchedEducation.length) {
        reasons.push("Your education has relevant keywords");
      }

      if (matchedExperience.length) {
        reasons.push("Your experience has relevant keywords");
      }

      if (!reasons.length) {
        reasons.push("No strong profile overlap identified yet");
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

    res.json({
      success: true,
      matches
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = { getFounders, getMatches };
