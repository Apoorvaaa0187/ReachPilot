
const express = require("express");
const router = express.Router();

const {
  generateEmail,
  getOutreach,
  updateOutreach
} = require("../controllers/outreachController");

const { protect } = require("../middleware/authMiddleware");

router.post("/generate", protect, generateEmail);
router.get("/", protect, getOutreach);
router.put("/:id", protect, updateOutreach);

module.exports = router;
