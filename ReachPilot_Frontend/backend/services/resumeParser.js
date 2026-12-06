
const pdfParse = require("pdf-parse");

const extractResumeData = async (filePath) => {
  const fs = require("fs");

  const buffer = fs.readFileSync(filePath);
  const pdfData = await pdfParse(buffer);

  const text = pdfData.text;

  // Extract email
  const emailMatch = text.match(
    /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
  );

  // Extract phone number
  const phoneMatch = text.match(
    /(?:\+91[\s-]?)?[6-9]\d{9}/
  );

  // Basic skill detection
  const knownSkills = [
    "JavaScript", "TypeScript", "React", "React.js",
    "Node.js", "Express", "MongoDB", "Python",
    "Java", "C++", "HTML", "CSS", "Tailwind",
    "AWS", "Docker", "Git", "SQL", "Machine Learning"
  ];

  const skills = knownSkills.filter(skill =>
    new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(text)
  );

  return {
    email: emailMatch ? emailMatch[0] : "",
    phone: phoneMatch ? phoneMatch[0] : "",
    skills,
    extractedText: text
  };
};

module.exports = extractResumeData;
