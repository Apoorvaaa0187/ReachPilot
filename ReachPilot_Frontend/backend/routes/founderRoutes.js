const express = require("express");
const router = express.Router();

const { getFounders, getMatches } = require("../controllers/founderController");
const { protect } = require("../middleware/authMiddleware");

router.get("/", getFounders);
router.get("/matches", protect, getMatches);

module.exports = router;