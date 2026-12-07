
const express = require("express");
const multer = require("multer");
const router = express.Router();

const {
  getProfile,
  updateProfile,
  uploadResume
} = require("../controllers/profileController");

const { protect } = require("../middleware/authMiddleware");
const upload = require("../utils/upload");

const uploadResumeFile = (req, res, next) => {
  upload.single("resume")(req, res, error => {
    if (!error) return next();

    const isSizeError = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
    return res.status(isSizeError ? 413 : 400).json({
      success: false,
      message: isSizeError ? "The PDF must be 5 MB or smaller." : error.message
    });
  });
};

// Get profile
router.get("/", protect, getProfile);

// Create or update profile
router.put("/", protect, updateProfile);

// Upload resume
router.post(
  "/resume",
  protect,
  uploadResumeFile,
  uploadResume
);

module.exports = router;
