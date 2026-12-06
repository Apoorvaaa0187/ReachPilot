
const express = require("express");
const router = express.Router();

const {
  getProfile,
  updateProfile,
  uploadResume
} = require("../controllers/profileController");

const { protect } = require("../middleware/authMiddleware");
const upload = require("../utils/upload");

// Get profile
router.get("/", protect, getProfile);

// Create or update profile
router.put("/", protect, updateProfile);

// Upload resume
router.post(
  "/resume",
  protect,
  upload.single("resume"),
  uploadResume
);

module.exports = router;
