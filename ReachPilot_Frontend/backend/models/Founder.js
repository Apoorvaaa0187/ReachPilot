
const mongoose = require("mongoose");

const founderSchema = new mongoose.Schema(
  {
    founderName: {
      type: String,
      required: true,
      trim: true
    },
    designation: {
      type: String,
      default: "Founder"
    },
    startupName: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      default: ""
    },
    industry: {
      type: String,
      default: ""
    },
    location: {
      type: String,
      default: "India"
    },
    skills: {
      type: [String],
      default: []
    },
    interests: {
      type: [String],
      default: []
    },
    linkedinUrl: {
      type: String,
      default: ""
    },
    website: {
      type: String,
      default: ""
    },
    email: {
      type: String,
      default: ""
    },
    emailStatus: {
      type: String,
      enum: ["unknown", "unverified", "verified"],
      default: "unknown"
    },
    source: {
      type: String,
      default: "Demo dataset"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Founder", founderSchema);
