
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

const uploadFounderCsv = (req, res, next) => {
  uploadCsv.single("file")(req, res, error => {
    if (!error) return next();
    const tooLarge = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE";
    return res.status(tooLarge ? 413 : 400).json({
      success: false,
      message: tooLarge ? "CSV files must be 5 MB or smaller." : error.message
    });
  });
};

router.get("/", getFounders);
router.get("/matches", protect, getMatches);

router.post(
  "/import",
  protect,
  uploadFounderCsv,
  importFounders
);

module.exports = router;
