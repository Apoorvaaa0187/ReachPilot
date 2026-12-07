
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
    // Optional founder-specific details. Older records remain valid and score as missing.
    education: {
      type: [String],
      default: []
    },
    experience: {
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
      enum: ["unknown", "unverified", "provider_reported", "verified"],
      default: "unknown"
    },
    source: {
      type: String,
      default: "Demo dataset"
    },
    sourceUrl: {
  type: String,
  default: ""
},
sourceType: {
  type: String,
  enum: [
    "official_company",
    "government_portal",
    "accelerator",
    "licensed_dataset",
    "user_submitted",
    "demo"
  ],
  default: "demo"
},
lastVerifiedAt: {
  type: Date,
  default: null
},
emailSourceUrl: {
  type: String,
  default: ""
},
emailVerifiedAt: {
  type: Date,
  default: null
},
emailVerificationMethod: {
  type: String,
  default: ""
}
  },
  { timestamps: true }
);

module.exports = mongoose.model("Founder", founderSchema);
