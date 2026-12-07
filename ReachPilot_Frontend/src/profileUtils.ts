export type EducationEntry = {
  institution?: string;
  degree?: string;
  field?: string;
  graduationYear?: string | number;
  details?: string;
};

export type ExperienceEntry = {
  company?: string;
  role?: string;
  description?: string;
  duration?: string;
};

const canonical = (value: string) => value
  .normalize('NFKC')
  .trim()
  .toLocaleLowerCase()
  .replace(/\bnode(?:\.\s*js|\s+js)?\b/g, 'nodejs')
  .replace(/\breact(?:\.\s*js|\s+js)?\b/g, 'reactjs')
  .replace(/\bjs\b/g, 'javascript')
  .replace(/\bfront[\s-]?end\b/g, 'frontend')
  .replace(/\bback[\s-]?end\b/g, 'backend')
  .replace(/\be[\s-]?commerce\b/g, 'ecommerce')
  .replace(/[^\p{L}\p{N}+#]+/gu, '');

export const uniqueTextValues = (values: string[]) => {
  const seen = new Set<string>();
  return values.map(value => value.trim()).filter(value => {
    const key = canonical(value);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const splitListText = (value: string) => uniqueTextValues(
  value.split(/[\n,;]+/).map(item => item.trim()).filter(Boolean)
);

const parseLabelledLine = (line: string, labels: string[]) => {
  const cells = line.split(/\s+\|\s+/);
  const result: Record<string, string> = {};
  for (const cell of cells) {
    const separator = cell.indexOf(':');
    if (separator < 0) return null;
    const key = cell.slice(0, separator).trim().toLowerCase();
    if (!labels.includes(key)) return null;
    result[key] = cell.slice(separator + 1).trim();
  }
  return result;
};

export const formatEducationEntry = (entry: EducationEntry) => {
  const details = String(entry.details || '').trim();
  const structured = [entry.institution, entry.degree, entry.field, entry.graduationYear]
    .some(value => String(value || '').trim());
  if (details && !structured) return details;
  return [
    entry.institution && `Institution: ${entry.institution}`,
    entry.degree && `Degree: ${entry.degree}`,
    entry.field && `Field: ${entry.field}`,
    entry.graduationYear && `Year: ${entry.graduationYear}`,
    details && `Details: ${details}`
  ].filter(Boolean).join(' | ');
};

export const parseEducationLine = (line: string): EducationEntry => {
  const fields = parseLabelledLine(line.trim(), ['institution', 'degree', 'field', 'year', 'details']);
  if (!fields) return { institution: '', degree: '', field: '', graduationYear: '', details: line.trim() };
  return {
    institution: fields.institution || '',
    degree: fields.degree || '',
    field: fields.field || '',
    graduationYear: fields.year || '',
    details: fields.details || ''
  };
};

export const formatExperienceEntry = (entry: ExperienceEntry) => {
  const description = String(entry.description || '').trim();
  const structured = [entry.role, entry.company, entry.duration].some(value => String(value || '').trim());
  if (description && !structured) return description;
  return [
    entry.role && `Role: ${entry.role}`,
    entry.company && `Company: ${entry.company}`,
    entry.duration && `Duration: ${entry.duration}`,
    description && `Details: ${description}`
  ].filter(Boolean).join(' | ');
};

export const parseExperienceLine = (line: string): ExperienceEntry => {
  const fields = parseLabelledLine(line.trim(), ['role', 'company', 'duration', 'details']);
  if (!fields) return { company: '', role: '', duration: '', description: line.trim() };
  return {
    role: fields.role || '',
    company: fields.company || '',
    duration: fields.duration || '',
    description: fields.details || ''
  };
};

const mergeMultiline = (existing: string, additions: string[], parse: (line: string) => object, keyOf: (entry: object) => string, format: (entry: never) => string) => {
  const lines = [...existing.split('\n').map(line => line.trim()).filter(Boolean), ...additions.map(line => line.trim()).filter(Boolean)];
  const unique = new Map<string, object>();
  for (const line of lines) {
    const entry = parse(line);
    const key = keyOf(entry);
    if (key && !unique.has(key)) unique.set(key, entry);
  }
  return [...unique.values()].map(entry => format(entry as never)).filter(Boolean).join('\n');
};

export const mergeEducationText = (existing: string, additions: string[]) => mergeMultiline(
  existing,
  additions,
  parseEducationLine,
  entry => {
    const item = entry as EducationEntry;
    return canonical(item.details || [item.institution, item.degree, item.field, item.graduationYear].filter(Boolean).join(' '));
  },
  formatEducationEntry
);

export const mergeExperienceText = (existing: string, additions: string[]) => mergeMultiline(
  existing,
  additions,
  parseExperienceLine,
  entry => {
    const item = entry as ExperienceEntry;
    return canonical([item.role, item.company, item.duration, item.description].filter(Boolean).join(' '));
  },
  formatExperienceEntry
);

export const profileFieldsToPayload = (profile: {
  summary: string;
  education: string;
  skills: string;
  experience: string;
  interests: string;
}) => ({
  headline: profile.summary.trim(),
  education: uniqueTextValues(profile.education.split('\n').map(line => line.trim()).filter(Boolean))
    .map(parseEducationLine)
    .map(entry => ({
      ...entry,
      graduationYear: /^\d{4}$/.test(String(entry.graduationYear || '')) ? Number(entry.graduationYear) : undefined
    })),
  skills: splitListText(profile.skills),
  experience: uniqueTextValues(profile.experience.split('\n').map(line => line.trim()).filter(Boolean)).map(parseExperienceLine),
  interests: splitListText(profile.interests)
});
