
const Outreach = require("../models/Outreach");
const Founder = require("../models/Founder");
const Profile = require("../models/Profile");

// Generate and save a personalized email draft
const generateEmail = async (req, res) => {
  try {
    const { founderId } = req.body;

    const [profile, founder] = await Promise.all([
      Profile.findOne({ user: req.user._id }),
      Founder.findById(founderId)
    ]);

    if (!profile || !founder) {
      return res.status(404).json({
        success: false,
        message: "Profile or founder not found."
      });
    }

    const skills = (profile.skills || []).slice(0, 4).join(", ");
    const interests = (profile.interests || []).join(", ");

    const subject = `Exploring opportunities at ${founder.startupName}`;

    const body = `Hi ${founder.founderName},

I came across ${founder.startupName} and found your work in ${founder.industry || "technology"} interesting.

I'm a Computer Science undergraduate with experience in ${skills || "software development"}. My interests include ${interests || "technology and software development"}.

I'd love to learn more about your work at ${founder.startupName} and explore whether there might be an opportunity to contribute to your team.

Thank you for your time.

Best regards,
${req.user.name}`;

    const outreach = await Outreach.create({
      user: req.user._id,
      founder: founder._id,
      subject,
      body,
      recipientEmail: founder.email || "",
      status: "draft"
    });

    res.status(201).json({
      success: true,
      message: "Personalized email draft generated!",
      outreach
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Get outreach history
const getOutreach = async (req, res) => {
  try {
    const outreach = await Outreach.find({
      user: req.user._id
    }).populate("founder");

    res.json({ success: true, outreach });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Update draft or outreach status
const updateOutreach = async (req, res) => {
  try {
    const { subject, body, status, notes } = req.body;

    const outreach = await Outreach.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!outreach) {
      return res.status(404).json({
        success: false,
        message: "Outreach record not found."
      });
    }

    if (subject !== undefined) outreach.subject = subject;
    if (body !== undefined) outreach.body = body;
    if (notes !== undefined) outreach.notes = notes;

    if (status !== undefined) {
      if (status === "sent" && !outreach.sentAt) {
        outreach.sentAt = new Date();
      }
      outreach.status = status;
    }

    await outreach.save();

    res.json({
      success: true,
      message: "Outreach updated!",
      outreach
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Delete an outreach record owned by the authenticated user
const deleteOutreach = async (req, res) => {
  try {
    const outreach = await Outreach.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!outreach) {
      return res.status(404).json({
        success: false,
        message: "Outreach record not found."
      });
    }

    return res.json({
      success: true,
      message: "Outreach record deleted."
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  generateEmail,
  getOutreach,
  updateOutreach,
  deleteOutreach
};

