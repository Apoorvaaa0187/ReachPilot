
const express = require("express");
const multer = require("multer");
const router = express.Router();

const {
  getFounders,
  getMatches
} = require("../controllers/founderController");

const {
  importFounders
} = require("../controllers/founderImportController");

const { protect } = require("../middleware/authMiddleware");

const uploadCsv = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, callback) => {
    if (!file.originalname.toLowerCase().endsWith(".csv")) {
      return callback(new Error("Only CSV files are allowed."));
    }

    callback(null, true);
  }
});

router.get("/", getFounders);
router.get("/matches", protect, getMatches);

router.post(
  "/import",
  protect,
  uploadCsv.single("file"),
  importFounders
);

module.exports = router;
