
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const Founder = require("./models/Founder");
const path = require("path");

dotenv.config({ path: path.join(__dirname, ".env") });

const founders = [
  {
    founderName: "Demo Founder 1",
    designation: "Co-Founder",
    startupName: "TechNova",
    description: "A startup building web platforms for businesses.",
    industry: "SaaS",
    location: "Bengaluru, India",
    skills: ["React", "JavaScript", "Node.js", "MongoDB"],
    interests: ["Frontend Development", "Full Stack Development"],
    source: "Demo record - replace with verified public data"
  },
  {
    founderName: "Demo Founder 2",
    designation: "Founder",
    startupName: "CloudNest",
    description: "Cloud infrastructure and automation solutions.",
    industry: "Cloud Computing",
    location: "Pune, India",
    skills: ["AWS", "Python", "Docker", "JavaScript"],
    interests: ["Cloud Computing", "Backend Development"],
    source: "Demo record - replace with verified public data"
  },
  {
    founderName: "Demo Founder 3",
    designation: "Founder",
    startupName: "DataBridge",
    description: "Building data-driven software products.",
    industry: "Technology",
    location: "Hyderabad, India",
    skills: ["Python", "Machine Learning", "React", "SQL"],
    interests: ["Machine Learning", "Full Stack Development"],
    source: "Demo record - replace with verified public data"
  }
];

async function seed() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is not configured in backend/.env");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    await Founder.deleteMany({});
    await Founder.insertMany(founders);
    console.log("Sample founders inserted successfully!");
  } catch (error) {
    console.error("Founder seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
