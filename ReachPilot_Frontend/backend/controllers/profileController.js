
const Profile = require("../models/Profile");
const path = require("path");
const fs = require("fs");
const extractResumeData = require("../services/resumeParser");
// Get logged-in user's profile
const getProfile = async (req, res) => {
  try {
    const profile = await Profile.findOne({ user: req.user._id });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Profile not found."
      });
    }

    res.status(200).json({
      success: true,
      profile
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Create or update profile
const updateProfile = async (req, res) => {
  try {
    const allowedFields = [
      "headline",
      "education",
      "skills",
      "interests",
      "experience"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const profile = await Profile.findOneAndUpdate(
      { user: req.user._id },
      { $set: updates, $setOnInsert: { user: req.user._id } },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: "Profile saved successfully!",
      profile
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// Upload resume

const uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select a resume to upload."
      });
    }

    // Currently parsing PDF files only
    if (path.extname(req.file.originalname).toLowerCase() !== ".pdf") {
      return res.status(400).json({
        success: false,
        message: "Automatic extraction currently supports PDF files only."
      });
    }

    // Extract information from uploaded PDF
    const extractedData = await extractResumeData(req.file.path);

    const existingProfile = await Profile.findOne({
      user: req.user._id
    });

    // Delete previous resume when replacing it
    if (existingProfile?.resume?.filePath) {
      const oldFilePath = path.resolve(existingProfile.resume.filePath);
      const uploadRoot = path.resolve(__dirname, "../uploads/resumes");

      if (oldFilePath.startsWith(uploadRoot + path.sep)) {
        await fs.promises.unlink(oldFilePath).catch(() => {});
      }
    }

    // Save extracted information in MongoDB
    const profile = await Profile.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: {
          skills: extractedData.skills,
          resume: {
            fileName: req.file.originalname,
            filePath: req.file.path,
            uploadedAt: new Date(),
            extractedEmail: extractedData.email,
            extractedPhone: extractedData.phone,
            extractedSkills: extractedData.skills
          }
        },
        $setOnInsert: {
          user: req.user._id
        }
      },
      { new: true, upsert: true, runValidators: true }
    );
    res.status(200).json({
      success: true,
      message: "Resume uploaded and parsed successfully!",
      extractedData: {
        email: extractedData.email,
        phone: extractedData.phone,
        skills: extractedData.skills
      },
      profile
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
    const extractedData = await extractResumeData(req.file.path);

  }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadResume
};