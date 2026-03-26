const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for",
  "of", "with", "by", "from", "is", "it", "its", "as", "was", "are",
  "be", "been", "being", "have", "has", "had", "do", "does", "did",
  "will", "would", "could", "should", "may", "might", "can", "shall",
  "not", "no", "nor", "so", "if", "then", "than", "that", "this",
  "these", "those", "there", "here", "where", "when", "how", "what",
  "which", "who", "whom", "we", "you", "he", "she", "they", "i", "me",
  "my", "your", "his", "her", "our", "their", "up", "out", "about",
  "into", "through", "during", "before", "after", "above", "below",
  "between", "each", "every", "all", "both", "few", "more", "most",
  "other", "some", "such", "very", "just", "also", "over",
]);

function extractKeywords(text: string): Set<string> {
  const cleaned = text.toLowerCase().replace(/[^a-z0-9\s]/g, " ");
  const words = cleaned
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
  return new Set(words);
}

export function keywordSimilarity(textA: string, textB: string): number {
  const kwA = extractKeywords(textA);
  const kwB = extractKeywords(textB);
  if (kwA.size < 1 || kwB.size < 1) return 0;

  let shared = 0;
  for (const w of kwA) {
    if (kwB.has(w)) shared++;
  }

  const union = new Set([...kwA, ...kwB]).size;
  return union > 0 ? shared / union : 0;
}

export function findBestMatch(
  target: string,
  candidates: { id: string; text: string }[]
): { id: string; score: number } | null {
  let best: { id: string; score: number } | null = null;
  for (const c of candidates) {
    const score = keywordSimilarity(target, c.text);
    if (!best || score > best.score) {
      best = { id: c.id, score };
    }
  }
  return best && best.score > 0 ? best : null;
}
