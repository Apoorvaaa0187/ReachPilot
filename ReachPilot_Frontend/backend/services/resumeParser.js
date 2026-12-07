const fs = require("fs");
const pdfParse = require("pdf-parse");

const SKILLS = [
  ["JavaScript", ["javascript", "js"]], ["TypeScript", ["typescript", "ts"]],
  ["React", ["react", "react.js", "reactjs"]], ["Node.js", ["node.js", "nodejs"]],
  ["Next.js", ["next.js", "nextjs"]], ["Express", ["express", "express.js"]],
  ["MongoDB", ["mongodb"]], ["PostgreSQL", ["postgresql", "postgres"]], ["MySQL", ["mysql"]],
  ["Redis", ["redis"]], ["SQL", ["sql"]], ["Python", ["python"]], ["Java", ["java"]],
  ["C++", ["c++"]], ["C#", ["c#"]], ["Go", ["golang"]], ["Rust", ["rust"]],
  ["PHP", ["php"]], ["Ruby", ["ruby"]], ["Swift", ["swift"]], ["Kotlin", ["kotlin"]],
  ["HTML", ["html"]], ["CSS", ["css"]], ["Tailwind CSS", ["tailwind", "tailwind css"]],
  ["AWS", ["aws", "amazon web services"]], ["Azure", ["azure"]], ["Google Cloud", ["google cloud", "gcp"]],
  ["Docker", ["docker"]], ["Kubernetes", ["kubernetes", "k8s"]], ["Git", ["git"]],
  ["Machine Learning", ["machine learning", "ml"]], ["Artificial Intelligence", ["artificial intelligence", "ai"]],
  ["Data Analysis", ["data analysis", "data analytics"]], ["Data Science", ["data science"]],
  ["Pandas", ["pandas"]], ["TensorFlow", ["tensorflow"]], ["PyTorch", ["pytorch"]],
  ["Excel", ["microsoft excel", "excel"]], ["Power BI", ["power bi"]], ["Tableau", ["tableau"]],
  ["Figma", ["figma"]], ["UI/UX Design", ["ui/ux", "ux/ui", "user experience design"]],
  ["Product Management", ["product management"]], ["Project Management", ["project management"]],
  ["Agile", ["agile"]], ["Communication", ["communication skills"]]
];

const SECTION_NAMES = new Map([
  ["summary", "summary"], ["professional summary", "summary"], ["profile", "summary"], ["objective", "summary"],
  ["skills", "skills"], ["technical skills", "skills"], ["core skills", "skills"], ["key skills", "skills"], ["technical competencies", "skills"], ["competencies", "skills"],
  ["education", "education"], ["academic background", "education"], ["educational background", "education"], ["qualifications", "education"],
  ["experience", "experience"], ["work experience", "experience"], ["professional experience", "experience"], ["employment history", "experience"], ["work history", "experience"], ["employment", "experience"],
  ["interests", "interests"], ["areas of interest", "interests"], ["professional interests", "interests"], ["hobbies and interests", "interests"],
  ["projects", "projects"], ["certifications", "certifications"], ["certificates", "certifications"], ["languages", "languages"], ["references", "references"]
]);

const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const cleanLine = line => String(line || "")
  .replace(/[\u2022\u25cf\u25aa\u2013\u2014]/g, " ")
  .replace(/^\s*[-*▪]+\s*/, "")
  .replace(/\s+/g, " ")
  .trim();

const sectionName = line => {
  const candidate = cleanLine(line).replace(/[:：]\s*$/, "").toLowerCase();
  return SECTION_NAMES.get(candidate) || null;
};

const getSections = text => {
  const sections = new Map();
  let current = null;

  for (const rawLine of String(text || "").split(/\r?\n/)) {
    const heading = sectionName(rawLine);
    if (heading) {
      current = heading;
      if (!sections.has(current)) sections.set(current, []);
      continue;
    }
    if (current) {
      const line = cleanLine(rawLine);
      if (line) sections.get(current).push(line);
    }
  }

  return sections;
};

const unique = values => {
  const seen = new Set();
  return values.filter(value => {
    const key = String(value).toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, "").trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const detectSkills = text => unique(SKILLS.filter(([, aliases]) => aliases.some(alias => {
  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegex(alias)}(?=$|[^a-z0-9])`, "i");
  return pattern.test(text);
})).map(([display]) => display));

const extractEducation = lines => lines.map(details => {
  const yearMatch = details.match(/\b(?:19|20)\d{2}(?:\s*[-–]\s*(?:(?:19|20)?\d{2}))?\b/);
  const institutionMatch = details.match(/(?:^|[,|;])\s*([^,|;]*(?:university|college|institute|school|academy|polytechnic)[^,|;]*)/i);
  const degreeMatch = details.match(/\b(?:ph\.?d\.?|doctorate|master(?:'s)?(?:\s+of\s+[a-z]+)*|m\.?s(?:c)?\.?|bachelor(?:'s)?(?:\s+of\s+[a-z]+)*|b\.?s(?:c)?\.?|b\.?tech\.?|m\.?tech\.?|b\.?e\.?|m\.?e\.?|diploma)\b[^,|;]*/i);
  const fieldMatch = details.match(/\b(?:major\s+in|in)\s+([^,|;]+?)(?=\s+(?:from|at)\s+|[,|;]|$)/i);

  return {
    institution: institutionMatch ? institutionMatch[1].trim() : "",
    degree: degreeMatch ? degreeMatch[0].trim() : "",
    field: fieldMatch ? fieldMatch[1].trim() : "",
    graduationYear: yearMatch ? yearMatch[0].replace(/\s/g, "") : "",
    details
  };
});

const parseExperienceLine = details => {
  const pipeParts = details.split("|").map(part => part.trim()).filter(Boolean);
  const rolePattern = /\b(engineer|developer|designer|manager|analyst|consultant|intern|lead|director|specialist|coordinator|scientist|architect|officer|executive|associate|assistant|administrator|researcher|editor|teacher|professor)\b/i;

  if (pipeParts.length >= 2 && rolePattern.test(pipeParts[0])) {
    return {
      role: pipeParts[0],
      company: pipeParts[1],
      duration: pipeParts[2] || "",
      description: pipeParts.slice(3).join(" | ") || details
    };
  }

  const atMatch = details.match(/^(.{2,100}?)\s+(?:at|@)\s+([^,|;]+?)(?:\s*[,|;]\s*((?:19|20)\d{2}[^,|;]*))?$/i);
  if (atMatch && rolePattern.test(atMatch[1])) {
    return {
      role: atMatch[1].trim(),
      company: atMatch[2].trim(),
      duration: atMatch[3]?.trim() || "",
      description: details
    };
  }

  return { role: "", company: "", duration: "", description: details };
};

const extractResumeDataFromText = text => {
  const sourceText = String(text || "").replace(/\u0000/g, " ");
  const textAvailable = sourceText.replace(/\s/g, "").length >= 30;
  const sections = getSections(sourceText);
  const experienceLines = sections.get("experience") || [];
  const experience = experienceLines.map(parseExperienceLine);
  const interests = unique((sections.get("interests") || [])
    .flatMap(line => line.split(/[,;]+/))
    .map(cleanLine)
    .filter(Boolean));
  const summary = (sections.get("summary") || []).join(" ").trim();
  const emailMatch = sourceText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const phoneMatch = sourceText.match(/(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?)?\d{5}[\s-]?\d{5}/);

  return {
    textAvailable,
    message: textAvailable
      ? "Resume text extracted. Review the suggestions before adding them to your profile."
      : "This PDF has no selectable text. It may be scanned; use a text-based PDF or run OCR before uploading.",
    email: textAvailable && emailMatch ? emailMatch[0] : "",
    phone: textAvailable && phoneMatch ? phoneMatch[0] : "",
    suggestions: textAvailable ? {
      headline: summary,
      skills: detectSkills(sourceText),
      education: extractEducation(sections.get("education") || []),
      experience,
      companies: unique(experience.map(item => item.company).filter(Boolean)),
      interests
    } : {
      headline: "",
      skills: [],
      education: [],
      experience: [],
      companies: [],
      interests: []
    }
  };
};

const extractResumeDataFromBuffer = async buffer => {
  const pdfData = await pdfParse(buffer);
  return extractResumeDataFromText(pdfData.text);
};

const extractResumeData = async filePath =>
  extractResumeDataFromBuffer(await fs.promises.readFile(filePath));

module.exports = extractResumeData;
module.exports.extractResumeDataFromText = extractResumeDataFromText;
module.exports.extractResumeDataFromBuffer = extractResumeDataFromBuffer;
