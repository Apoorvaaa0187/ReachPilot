
const Outreach = require("../models/Outreach");
const Founder = require("../models/Founder");
const Profile = require("../models/Profile");
const { createOutreachDraft } = require("../services/outreachDraft");

// Generate and save a personalized email draft
const generateEmail = async (req, res) => {
  try {
    const { founderId, outreachId } = req.body;
    if (!founderId) {
      return res.status(400).json({ success: false, message: "Select a founder before generating a draft." });
    }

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

    const { subject, body } = createOutreachDraft({ profile, founder, userName: req.user.name });

    let outreach;
    let statusCode = 201;
    if (outreachId) {
      outreach = await Outreach.findOne({ _id: outreachId, user: req.user._id });
      if (!outreach) {
        return res.status(404).json({ success: false, message: "Outreach draft not found." });
      }
      const linkedFounderId = outreach.founder?._id || outreach.founder;
      if (String(linkedFounderId) !== String(founder._id)) {
        return res.status(400).json({ success: false, message: "A saved draft must remain linked to its original founder." });
      }
      if (outreach.status !== "draft") {
        return res.status(400).json({ success: false, message: "Only drafts can be regenerated." });
      }
      outreach.subject = subject;
      outreach.body = body;
      outreach.recipientEmail = ["verified", "provider_reported"].includes(founder.emailStatus) ? founder.email : "";
      await outreach.save();
      statusCode = 200;
    } else {
      outreach = await Outreach.create({
        user: req.user._id,
        founder: founder._id,
        subject,
        body,
        recipientEmail: ["verified", "provider_reported"].includes(founder.emailStatus) ? founder.email : "",
        status: "draft"
      });
    }

    return res.status(statusCode).json({
      success: true,
      message: "Personalized email draft generated!",
      outreach
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not generate the draft. Please try again."
    });
  }
};

// Get outreach history
const getOutreach = async (req, res) => {
  try {
    const outreach = await Outreach.find({
      user: req.user._id
    }).populate("founder").sort({ updatedAt: -1 });

    res.json({ success: true, outreach });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Could not load outreach records. Please try again."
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

    if (subject !== undefined && !String(subject).trim()) {
      return res.status(400).json({ success: false, message: "Draft subject cannot be empty." });
    }
    if (body !== undefined && !String(body).trim()) {
      return res.status(400).json({ success: false, message: "Draft body cannot be empty." });
    }
    if (status !== undefined && !["draft", "sent", "replied", "follow-up", "closed", "no-response"].includes(status)) {
      return res.status(400).json({ success: false, message: "Unsupported outreach status." });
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
      message: "Could not update the outreach record. Please try again."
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
      message: "Could not delete the outreach record. Please try again."
    });
  }
};

module.exports = {
  generateEmail,
  getOutreach,
  updateOutreach,
  deleteOutreach
};
