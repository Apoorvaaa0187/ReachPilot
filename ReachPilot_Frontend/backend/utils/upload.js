const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { MAX_RESUME_BYTES } = require("../services/profileIntelligence");

const uploadDir = path.join(__dirname, "../uploads/resumes");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, uploadDir),
  filename: (req, file, callback) => {
    const uniqueName = `${req.user._id}-${Date.now()}${path.extname(file.originalname).toLowerCase()}`;
    callback(null, uniqueName);
  }
});

const fileFilter = (_req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();
  if (extension !== ".pdf") {
    return callback(new Error("Only PDF resumes are supported."));
  }
  if (file.mimetype && file.mimetype !== "application/pdf") {
    return callback(new Error("The selected file must be a PDF."));
  }
  return callback(null, true);
};

module.exports = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_RESUME_BYTES }
});
