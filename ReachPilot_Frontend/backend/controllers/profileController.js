const Profile = require("../models/Profile");
const path = require("path");
const fs = require("fs");
const extractResumeData = require("../services/resumeParser");
const { dedupeRecords, uniqueValues, validatePdfBuffer } = require("../services/profileIntelligence");

const profileForResponse = profile => {
  const output = typeof profile?.toObject === "function" ? profile.toObject() : { ...profile };
  if (output.resume) delete output.resume.filePath;
  return output;
};

const getProfile = async (req, res) => {
  try {
    const profile = await Profile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(404).json({ success: false, message: "Profile not found." });
    }
    return res.status(200).json({ success: true, profile: profileForResponse(profile) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Could not load your profile." });
  }
};

const updateProfile = async (req, res) => {
  try {
    const updates = {};
    if (req.body.headline !== undefined) updates.headline = String(req.body.headline).trim();

    for (const field of ["skills", "interests"]) {
      if (req.body[field] !== undefined) {
        if (!Array.isArray(req.body[field])) {
          return res.status(400).json({ success: false, message: `${field} must be a list.` });
        }
        updates[field] = uniqueValues(req.body[field]);
      }
    }

    if (req.body.education !== undefined) {
      if (!Array.isArray(req.body.education)) {
        return res.status(400).json({ success: false, message: "education must be a list." });
      }
      updates.education = dedupeRecords(req.body.education, [
        "institution", "degree", "field", "graduationYear", "details"
      ]).map(item => ({
        ...item,
        graduationYear: /^\d{4}$/.test(item.graduationYear) ? Number(item.graduationYear) : undefined
      }));
    }

    if (req.body.experience !== undefined) {
      if (!Array.isArray(req.body.experience)) {
        return res.status(400).json({ success: false, message: "experience must be a list." });
      }
      updates.experience = dedupeRecords(req.body.experience, [
        "company", "role", "description", "duration"
      ]);
    }

    const profile = await Profile.findOneAndUpdate(
      { user: req.user._id },
      { $set: updates, $setOnInsert: { user: req.user._id } },
      { new: true, upsert: true, runValidators: true }
    );

    return res.status(200).json({ success: true, message: "Profile saved successfully!", profile: profileForResponse(profile) });
  } catch (error) {
    const isValidation = error.name === "ValidationError" || error.name === "CastError";
    return res.status(isValidation ? 400 : 500).json({
      success: false,
      message: isValidation ? error.message : "Could not save your profile. Please try again."
    });
  }
};

const isManagedResumePath = filePath => {
  if (!filePath) return false;
  const absolutePath = path.resolve(filePath);
  const uploadRoot = path.resolve(__dirname, "../uploads/resumes");
  return absolutePath.startsWith(uploadRoot + path.sep);
};

const removeUploadedFile = filePath =>
  fs.promises.unlink(filePath).catch(() => {});

const uploadResume = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Please select a PDF resume to upload." });
  }

  let extractedData;
  let existingProfile;
  try {
    const buffer = await fs.promises.readFile(req.file.path);
    const validation = validatePdfBuffer(buffer);
    if (!validation.valid) {
      await removeUploadedFile(req.file.path);
      return res.status(400).json({ success: false, message: validation.reason });
    }

    try {
      extractedData = await extractResumeData.extractResumeDataFromBuffer(buffer);
    } catch (error) {
      await removeUploadedFile(req.file.path);
      return res.status(422).json({
        success: false,
        message: "Could not read this PDF. Check that it is not damaged or password-protected, then try again."
      });
    }

    existingProfile = await Profile.findOne({ user: req.user._id });
    const profile = await Profile.findOneAndUpdate(
      { user: req.user._id },
      {
        $set: {
          // Uploading records the resume file only. Parsed profile values stay suggestions
          // until the user reviews and saves them through PUT /api/profile.
          resume: {
            fileName: req.file.originalname,
            filePath: req.file.path,
            uploadedAt: new Date()
          }
        },
        $setOnInsert: { user: req.user._id }
      },
      { new: true, upsert: true, runValidators: true }
    );

    if (existingProfile?.resume?.filePath &&
        existingProfile.resume.filePath !== req.file.path &&
        isManagedResumePath(existingProfile.resume.filePath)) {
      await removeUploadedFile(existingProfile.resume.filePath);
    }

    const { suggestions, textAvailable, message } = extractedData;
    return res.status(200).json({
      success: true,
      message,
      textAvailable,
      extractedData: { textAvailable, message, suggestions },
      profile: profileForResponse(profile)
    });
  } catch (error) {
    await removeUploadedFile(req.file.path);
    return res.status(500).json({ success: false, message: "The resume could not be saved. Please try again." });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadResume,
  isManagedResumePath
};
