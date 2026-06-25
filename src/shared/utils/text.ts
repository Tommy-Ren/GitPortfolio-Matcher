const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "into",
  "are",
  "was",
  "were",
  "you",
  "your",
  "our",
  "their",
  "they",
  "them",
  "have",
  "has",
  "had",
  "not",
  "but",
  "job",
  "role",
  "description",
  "skills",
  "skill",
  "experience",
  "team",
  "teams",
  "using",
  "used",
  "will",
  "what",
  "when",
  "where",
  "who",
  "why",
  "how",
  "etc",
]);

export function normalizeText(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9+.#/-]+/g, " ");
}

export function tokenizeWords(input: string): string[] {
  return normalizeText(input)
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 1 && !STOPWORDS.has(word));
}

export function uniqueWords(words: string[]): string[] {
  return [...new Set(words)];
}

export function findKeywordMatches(source: string, keywords: string[]): string[] {
  const normalized = normalizeText(source);
  return keywords.filter((keyword) =>
    normalized.includes(normalizeText(keyword)),
  );
}

export function sentenceSnippet(input: string, maxLength = 180): string {
  const trimmed = input.replace(/\s+/g, " ").trim();
  return trimmed.length <= maxLength
    ? trimmed
    : `${trimmed.slice(0, maxLength - 1).trim()}…`;
}
