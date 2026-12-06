
const express = require("express");
const router = express.Router();

const {
  getStartups,
  getStartupFilters,
  getStartupById,
  getStartupFounders
} = require("../controllers/startupController");

// Get available filter options
router.get("/filters", getStartupFilters);

// Search and filter startups
router.get("/", getStartups);

// Get founders associated with a startup
router.get("/:id/founders", getStartupFounders);

// Get details of a single startup
router.get("/:id", getStartupById);

module.exports = router;
