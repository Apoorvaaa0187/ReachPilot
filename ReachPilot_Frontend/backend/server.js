
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const profileRoutes = require("./routes/profileRoutes");
const founderRoutes = require("./routes/founderRoutes");
const outreachRoutes = require("./routes/outreachRoutes");
const startupRoutes = require("./routes/startupRoutes");
// Load environment variables
dotenv.config({ path: path.join(__dirname, ".env") });

// Connect to MongoDB
connectDB();

const app = express();

// MIDDLEWARE
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api/founders", founderRoutes);
app.use("/api/outreach", outreachRoutes);
// AUTHENTICATION ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/startups", startupRoutes);
app.use("/api", (_req, res) => res.status(404).json({ success: false, message: "API route not found." }));
// HOME ROUTE
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "ReachPilot API is running!"
  });
});

// START SERVER
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`ReachPilot server running on port ${PORT}`);
});
