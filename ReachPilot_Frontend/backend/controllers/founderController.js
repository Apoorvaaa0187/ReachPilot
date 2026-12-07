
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

    const userExperience = toArray(
      (profile.experience || []).flatMap(e => [
        e.company,
        e.role,
        e.description
      ])
    );

const industryRelevance = {
  "e commerce": [
    "frontend development",
    "full stack development",
    "web development",
    "software development",
    "product development"
  ],
  "fintech": [
    "backend development",
    "full stack development",
    "software development",
    "database management"
  ],
  "saas": [
    "frontend development",
    "full stack development",
    "backend development",
    "software development"
  ]
};

    const matches = founders.map(founder => {
      const founderSkills = toArray(founder.skills);
      const founderInterests = toArray(founder.interests);
      const founderText = normalize([
        founder.startupName,
        founder.designation,
        founder.industry,
        founder.description
      ].join(" "));

      const industry = normalize(founder.industry);

      const industryMatches = userInterests.filter(interest =>
        (industryRelevance[industry] || []).some(
          relevantInterest => isRelated(interest, relevantInterest)
        )
      );

      // Only count skills explicitly mentioned in founder data.
      const matchedSkills = userSkills.filter(skill =>
        founderSkills.some(founderSkill =>
          isRelated(skill, founderSkill)
        ) ||
        (skill.length >= 4 && founderText.includes(skill))
      );

      // Compare interests with the founder's documented business context.
      const matchedInterests = userInterests.filter(interest =>
        founderInterests.some(founderInterest =>
          isRelated(interest, founderInterest)
        ) ||
        (interest.length >= 4 && founderText.includes(interest))
      );

      const matchedEducation = userEducation.filter(education =>
        education.length >= 4 &&
        founderText.includes(education)
      );

      const matchedExperience = userExperience.filter(experience =>
        experience.length >= 4 &&
        founderText.includes(experience)
      );

      const dimensions = [];

      if (userSkills.length && (founderSkills.length || founderText)) {
        dimensions.push({
          weight: 50,
          score: matchedSkills.length / userSkills.length
        });
      }

      if (userInterests.length && (founderInterests.length || founderText)) {
        dimensions.push({
          weight: 25,
          score: matchedInterests.length / userInterests.length
        });
      }

      if (userEducation.length && founderText) {
        dimensions.push({
          weight: 15,
          score: matchedEducation.length / userEducation.length
        });
      }

      if (userExperience.length && founderText) {
        dimensions.push({
          weight: 10,
          score: matchedExperience.length / userExperience.length
        });
      }
// Industry-context relevance is an inferred signal,
// not proof of the founder's personal technical skills.
if (industryMatches.length > 0) {
  dimensions.push({
    weight: 15,
    score: Math.min(
      industryMatches.length / Math.max(userInterests.length, 1),
      1
    )
  });
}
      const availableWeight = dimensions.reduce(
        (total, item) => total + item.weight,
        0
      );

      const score = availableWeight
        ? Math.round(
            dimensions.reduce(
              (total, item) => total + item.score * item.weight,
              0
            ) / availableWeight * 100
          )
        : 0;

      const reasons = [];

      if (matchedSkills.length) {
        reasons.push(`Documented skill overlap: ${matchedSkills.join(", ")}`);
      }

      if (matchedInterests.length) {
        reasons.push(`Business interest overlap: ${matchedInterests.join(", ")}`);
      }

      if (industryMatches.length) {
        reasons.push(
          `Industry-context relevance (inferred): ${industryMatches.join(", ")}`
        );
      }

      if (matchedEducation.length) {
        reasons.push(`Education keyword overlap: ${matchedEducation.join(", ")}`);
      }

      if (matchedExperience.length) {
        reasons.push(`Experience keyword overlap: ${matchedExperience.join(", ")}`);
      }

      if (!reasons.length) {
        reasons.push(
          "Insufficient documented overlap. More founder or company information is needed."
        );
      }

      return {
        founder,
        score,
        matchedSkills,
        matchedInterests,
        industryMatches,
        matchedEducation,
        matchedExperience,
        reasons,
        matchDataAvailable: availableWeight > 0
      };
    });

    matches.sort((a, b) => b.score - a.score);

    res.json({
      success: true,
      matches
    });

  } catch (error) {
    console.error("Founder matching error:", error);

    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = { getFounders, getMatches };
