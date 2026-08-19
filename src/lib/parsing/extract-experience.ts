// Heuristic work-experience parsing, scoped to the resume's "Experience"
// section (not the whole document) — counting date ranges anywhere in a
// resume conflates education years, birth years, and graduation dates with
// actual employment, which is what produced wildly wrong totals like "5-8
// years" for a fresher whose only real dated entry was a 3-month internship.

export interface HeuristicExperienceEntry {
  title: string | null;
  company: string | null;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  isInternship: boolean;
  months: number | null;
}

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

const DATE_TOKEN = `(?:[A-Za-z]{3,9}\\.?\\s+\\d{4}|\\d{1,2}[/-]\\d{4}|\\d{4})`;
const RANGE_RE = new RegExp(`(${DATE_TOKEN})\\s*(?:-|–|—|to)\\s*(${DATE_TOKEN}|Present|Current|Now)`, "i");

const EXPERIENCE_SECTION_RE = /^(work experience|professional experience|experience|employment history|employment)\s*:?\s*$/i;
const NEXT_SECTION_RE = /^(education|skills|technical skills|projects?|certifications?|awards?|publications?|references?|summary|objective|languages)\s*:?\s*$/i;

const INTERN_RE = /\bintern(?:ship)?\b/i;

function parseDateToken(token: string): { year: number; month: number } | null {
  const t = token.trim();
  if (/present|current|now/i.test(t)) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }
  const monthYear = t.match(/^([A-Za-z]{3,9})\.?\s+(\d{4})$/);
  if (monthYear) {
    const m = MONTHS[monthYear[1].slice(0, 3).toLowerCase()];
    if (m !== undefined) return { year: parseInt(monthYear[2], 10), month: m };
  }
  const numeric = t.match(/^(\d{1,2})[/-](\d{4})$/);
  if (numeric) {
    const m = Math.min(11, Math.max(0, parseInt(numeric[1], 10) - 1));
    return { year: parseInt(numeric[2], 10), month: m };
  }
  const yearOnly = t.match(/^(\d{4})$/);
  if (yearOnly) return { year: parseInt(yearOnly[1], 10), month: 0 };
  return null;
}

function monthsBetween(startToken: string, endToken: string): number | null {
  const start = parseDateToken(startToken);
  const end = parseDateToken(endToken);
  if (!start || !end) return null;
  const months = (end.year - start.year) * 12 + (end.month - start.month);
  if (months < 0 || months > 12 * 40) return null;
  return Math.max(1, months);
}

function isolateExperienceSection(lines: string[]): string[] {
  const startIdx = lines.findIndex((l) => EXPERIENCE_SECTION_RE.test(l.trim()));
  if (startIdx === -1) return lines;
  let endIdx = lines.length;
  for (let i = startIdx + 1; i < lines.length; i++) {
    if (NEXT_SECTION_RE.test(lines[i].trim())) {
      endIdx = i;
      break;
    }
  }
  return lines.slice(startIdx + 1, endIdx);
}

export function extractExperienceEntriesHeuristic(fullText: string): HeuristicExperienceEntry[] {
  const allLines = fullText.split("\n").map((l) => l.trim());
  const sectionLines = isolateExperienceSection(allLines).filter((l) => l.length > 0);

  const entries: HeuristicExperienceEntry[] = [];
  let pendingHeaderLine: string | null = null;
  let sawAnyEntry = false;

  for (let i = 0; i < sectionLines.length; i++) {
    const line = sectionLines[i];
    const rangeMatch = line.match(RANGE_RE);

    if (!rangeMatch) {
      if (!sawAnyEntry) {
        // Still before the first dated entry — accumulate as a candidate title/company header.
        pendingHeaderLine = pendingHeaderLine ? `${pendingHeaderLine} ${line}` : line;
      } else {
        const last = entries[entries.length - 1];
        last.description = last.description ? `${last.description} ${line}` : line;
      }
      continue;
    }

    const before = line.slice(0, rangeMatch.index).replace(/[\s([|,-]+$/, "").trim();
    const headerText = before.length > 3 ? before : pendingHeaderLine;
    pendingHeaderLine = null;
    sawAnyEntry = true;

    const [title, ...companyParts] = (headerText ?? "").split(/,|\||–|-{2,}/).map((s) => s.trim());
    const company = companyParts.join(", ").trim() || null;

    entries.push({
      title: title || headerText || null,
      company,
      startDate: rangeMatch[1].trim(),
      endDate: rangeMatch[2].trim(),
      description: null,
      isInternship: INTERN_RE.test(headerText ?? ""),
      months: monthsBetween(rangeMatch[1], rangeMatch[2]),
    });
  }

  return entries;
}

export function totalYearsFromEntries(entries: HeuristicExperienceEntry[]): number | null {
  const withMonths = entries.filter((e) => e.months != null);
  if (withMonths.length === 0) return null;
  const totalMonths = withMonths.reduce((sum, e) => sum + (e.months ?? 0), 0);
  return Math.round((totalMonths / 12) * 10) / 10;
}
