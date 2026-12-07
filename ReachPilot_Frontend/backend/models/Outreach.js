
const mongoose = require("mongoose");

const outreachSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    founder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Founder",
      required: true
    },
    subject: {
      type: String,
      required: true
    },
    body: {
      type: String,
      required: true
    },
    recipientEmail: {
      type: String,
      default: ""
    },
    status: {
      type: String,
      enum: ["draft", "sent", "replied", "follow-up", "closed", "no-response"],
      default: "draft"
    },
    sentAt: Date,
    notes: {
      type: String,
      default: ""
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Outreach", outreachSchema);
