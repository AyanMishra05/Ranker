// Utilities shared between the JD-relative scoring engine (scoring/engine.ts)
// and the category-relative scoring engine (scoring/category-engine.ts).

export const SENIORITY_LEVELS: Array<{ rank: number; keywords: RegExp }> = [
  { rank: 5, keywords: /principal|staff/i },
  { rank: 4, keywords: /lead|manager|architect|director/i },
  { rank: 3, keywords: /senior|sr\.?\b/i },
  { rank: 2, keywords: /\bmid\b|ii\b/i },
  { rank: 1, keywords: /junior|jr\.?\b|associate|entry/i },
];

export function seniorityRank(text: string | null): number | null {
  if (!text) return null;
  for (const level of SENIORITY_LEVELS) {
    if (level.keywords.test(text)) return level.rank;
  }
  return null;
}

export function tokenOverlapScore(a: string, b: string): number {
  const tokensA = new Set(a.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 1));
  const tokensB = new Set(b.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t.length > 1));
  if (tokensA.size === 0 || tokensB.size === 0) return 0;
  let overlap = 0;
  for (const t of tokensA) if (tokensB.has(t)) overlap++;
  return overlap / Math.max(tokensA.size, tokensB.size);
}

export const ACHIEVEMENT_KEYWORDS = [
  "led",
  "built",
  "launched",
  "improved",
  "reduced",
  "increased",
  "designed",
  "architected",
  "optimized",
  "automated",
  "delivered",
  "scaled",
];
