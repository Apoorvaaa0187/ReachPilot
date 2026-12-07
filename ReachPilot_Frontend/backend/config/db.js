
const mongoose = require("mongoose");

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      console.log("MongoDB URI not configured yet.");
      return;
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB connected successfully!");
  } catch (error) {
    // Avoid writing connection details, which can include deployment hostnames, to logs.
    console.error("MongoDB connection failed.");
    process.exit(1);
  }
};

module.exports = connectDB;
