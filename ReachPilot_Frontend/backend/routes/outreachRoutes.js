
const express = require("express");
const router = express.Router();

const {
  generateEmail,
  getOutreach,
  updateOutreach,
  deleteOutreach
} = require("../controllers/outreachController");

const { protect } = require("../middleware/authMiddleware");

router.post("/generate", protect, generateEmail);
router.get("/", protect, getOutreach);
router.put("/:id", protect, updateOutreach);
router.delete("/:id", protect, deleteOutreach);

module.exports = router;

