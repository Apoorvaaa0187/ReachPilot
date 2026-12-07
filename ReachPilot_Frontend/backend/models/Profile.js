
const mongoose = require("mongoose");

const profileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true
    },

    headline: {
      type: String,
      default: ""
    },

    education: [
      {
        institution: String,
        degree: String,
        field: String,
        graduationYear: Number,
        details: String
      }
    ],

    skills: {
      type: [String],
      default: []
    },

    interests: {
      type: [String],
      default: []
    },

    experience: [
      {
        company: String,
        role: String,
        description: String,
        duration: String
      }
    ],

    resume: {
  fileName: String,
  filePath: String,
  uploadedAt: Date,
  extractedEmail: String,
  extractedPhone: String,
  extractedSkills: {
    type: [String],
    default: []
  }
}
  },
  { timestamps: true }
);

module.exports = mongoose.model("Profile", profileSchema);
