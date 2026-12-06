
require("dotenv").config();

const mongoose = require("mongoose");
const Startup = require("./models/Startup");

async function check() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const count = await Startup.countDocuments();

    console.log("Startups stored in MongoDB:", count);

    const samples = await Startup.find()
      .limit(3)
      .select("startupName city state industries");

    console.log("Sample records:", samples);
  } catch (error) {
    console.error(error);
  } finally {
    await mongoose.disconnect();
  }
}

check();
