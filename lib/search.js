// Lowercase, strip punctuation/accents so "O'Connor" matches "oconnor".
function normalize(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Levenshtein distance, so slightly misread text still matches.
function distance(a, b) {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[a.length][b.length];
}

function similarity(a, b) {
  if (!a || !b) return 0;
  // very short words (Li, Wei, Ali) match too easily against noise,
  // so they must be read exactly
  if (a.length <= 3 || b.length <= 3) return a === b ? 1 : 0;
  return 1 - distance(a, b) / Math.max(a.length, b.length);
}

// Searches name, family name, cemetery and grave location ("section c plot 14").
export function searchMemorials(memorials, query) {
  const q = normalize(query || "");
  if (!q) return [];
  const words = q.split(" ").filter(Boolean);

  return memorials
    .map((m) => {
      const nameNorm = normalize(m.name);
      const nameWords = nameNorm.split(" ");
      const location = normalize(
        `${m.cemetery} section ${m.section} lot ${m.lot || ""} plot ${m.plot} ${m.section}${m.plot}`
      );
      const haystack = `${nameNorm} ${location} ${m.born} ${m.died}`;

      let score = 0;
      for (const w of words) {
        if (haystack.includes(w)) {
          score += 2;
        } else {
          const tolerance = w.length > 5 ? 2 : w.length > 3 ? 1 : 0;
          if (
            tolerance &&
            nameWords.some((nw) => distance(w, nw) <= tolerance)
          ) {
            score += 1;
          }
        }
      }
      return { memorial: m, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.memorial);
}

// Matches raw OCR text from a headstone photo to a memorial.
// Every word of the person's name must be found (allowing OCR typos), and
// matching birth/death years add confidence. Returns best matches first:
//   [{ memorial, confidence: 0..1 }]
export function matchFromText(memorials, ocrText) {
  const tokens = normalize(ocrText)
    .split(" ")
    .filter((t) => t.length > 1);

  if (tokens.length === 0) return [];

  const joined = tokens.join(" ");

  const results = memorials.map((m) => {
    // Use BOTH name and headstone text
    const searchableText = normalize(
      `${m.name} ${m.headstoneText || ""}`
    );

    const nameWords = searchableText
      .split(" ")
      .filter((w) => w.length > 1);

    let matches = 0;
    let score = 0;

    for (const nw of nameWords) {
      let best = 0;

      for (const token of tokens) {
        best = Math.max(best, similarity(nw, token));
      }

      if (joined.includes(nw)) {
        best = 1;
      }

      if (best >= 0.7) {
        matches++;
      }

      score += best;
    }

    const avgScore = nameWords.length ? score / nameWords.length : 0;

    // Check years
    const years = [
      String(m.born).match(/\d{4}/)?.[0],
      String(m.died).match(/\d{4}/)?.[0],
    ].filter(Boolean);

    let yearHits = 0;

    for (const year of years) {
      if (joined.includes(year)) {
        yearHits++;
      }
    }

    const yearBonus = yearHits * 0.2;

    let confidence = avgScore + yearBonus;

    confidence = Math.min(confidence, 1);

    return {
      memorial: m,
      confidence,
      matches,
      yearHits,
    };
  });

  return results
    .filter((r) => r.confidence >= 0.45)
    .sort((a, b) => b.confidence - a.confidence);
}
