
const mongoose = require("mongoose");

const startupSchema = new mongoose.Schema({
  startupName: {
    type: String,
    required: true,
    trim: true
  },
  website: { type: String, default: "" },
  detailUrl: { type: String, default: "" },
  country: { type: String, default: "India" },
  state: { type: String, default: "" },
  city: { type: String, default: "" },
  cityRaw: { type: String, default: "" },
  industries: { type: [String], default: [] },
  sectors: { type: [String], default: [] },
  stages: { type: [String], default: [] },
  dippNumber: { type: String, default: "" },
  cin: { type: String, default: "" },
  cinType: { type: String, default: "" },
  cinValid: { type: Boolean, default: null },
  listedDate: { type: String, default: "" },
  ideaBrief: { type: String, default: "" },

  datasetId: { type: String, default: "" },
  source: {
    type: String,
    default: "YashJO/startup-india-2026"
  },
  sourceType: {
    type: String,
    default: "independent_dataset"
  },
  datasetSnapshot: {
    type: String,
    default: "September 2026"
  }
}, { timestamps: true });

startupSchema.index({ datasetId: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("Startup", startupSchema);
