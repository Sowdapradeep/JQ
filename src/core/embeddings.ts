import { EMBEDDING_DIMENSIONS } from "./db/schema";

/**
 * Turns text into meaning-vectors. Similar meaning gives nearby vectors (cosine similarity).
 * `model` is stored with every vector so vectors from different providers are never compared.
 *
 * Implementations: `wordEmbeddings` (built in, no key, deterministic: also the test stand-in) and
 * the Voyage AI provider in src/server/ai.ts (real meaning-matching, needs VOYAGE_API_KEY).
 */
export interface EmbeddingProvider {
  readonly model: string;
  /** "document" for stored Problems, "query" for what someone types; some providers tune each. */
  embed(texts: string[], purpose: "document" | "query"): Promise<number[][]>;
}

export { EMBEDDING_DIMENSIONS };

/** Words too common to say anything about a Problem. */
const STOPWORDS = new Set(
  (
    "a an and are as at be been but by can cannot could do does doing for from get gets got had has have how i if in into is it its " +
    "just me more most my no not of on or our out so some than that the their them then there these they this those to too up " +
    "us very was we were what when where which while who why will with would you your every again also because only about over " +
    "people problem problems nobody seems happens"
  ).split(" "),
);

/** Very light stemming, so "buses", "bus" and "bussing" meet; good enough for matching, not for display. */
export function stem(word: string): string {
  let w = word;
  for (const suffix of ["ations", "ation", "ingly", "ings", "ing", "edly", "ies", "ied", "ers", "er", "ed", "es", "ly", "s"]) {
    if (w.length - suffix.length >= 3 && w.endsWith(suffix)) {
      w = w.slice(0, -suffix.length) + (suffix === "ies" || suffix === "ied" ? "y" : "");
      break;
    }
  }
  return w;
}

/** Lowercase word stems in any script, without stopwords. */
export function tokens(text: string): string[] {
  return (text.normalize("NFKC").toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])
    .filter((w) => w.length > 1 && !STOPWORDS.has(w))
    .map(stem);
}

/** FNV-1a: a small, fast, stable string hash. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function add(vector: number[], feature: string, weight: number) {
  const h = hash(feature);
  vector[h % EMBEDDING_DIMENSIONS] += h & 0x80000000 ? -weight : weight;
}

export function normalise(vector: number[]): number[] {
  const length = Math.hypot(...vector);
  return length === 0 ? vector : vector.map((v) => v / length);
}

/**
 * Built-in provider: no network, no key, same text always gives the same vector. It hashes word
 * stems, word pairs and word parts into a vector, so it matches Problems that share words or word
 * stems ("bus" ~ "buses", "power cut" ~ "power cuts"), but not true synonyms ("bus" ~ "transport").
 * Plug in a real provider for meaning-matching.
 */
export const wordEmbeddings: EmbeddingProvider = {
  model: "word-hash-v1",
  async embed(texts) {
    return texts.map((text) => {
      const vector = new Array<number>(EMBEDDING_DIMENSIONS).fill(0);
      const words = tokens(text);
      words.forEach((w, i) => {
        add(vector, `w:${w}`, 1);
        if (i > 0) add(vector, `b:${words[i - 1]}_${w}`, 0.6);
        // Word parts catch compound and inflected forms the stemmer misses.
        for (let j = 0; j + 4 <= w.length; j++) add(vector, `p:${w.slice(j, j + 4)}`, 0.25);
      });
      return normalise(vector);
    });
  },
};

/**
 * Test stand-in for real meaning-matching: each concept is a dimension, set when any of its words
 * appears. `concepts({ transport: ["bus", "train"] })` puts "bus" and "train" texts close together,
 * so tests can prove that matching works by meaning, not shared words.
 */
export function conceptEmbeddings(concepts: Record<string, string[]>): EmbeddingProvider {
  const names = Object.keys(concepts);
  if (names.length > EMBEDDING_DIMENSIONS) throw new Error("Too many concepts.");
  return {
    model: "test-concepts",
    async embed(texts) {
      return texts.map((text) => {
        const words = new Set(tokens(text));
        const vector = new Array<number>(EMBEDDING_DIMENSIONS).fill(0);
        names.forEach((name, i) => {
          if (concepts[name].some((w) => words.has(stem(w.toLowerCase())))) vector[i] = 1;
        });
        // A tiny constant keeps empty texts from being an all-zero vector (cosine undefined).
        vector[EMBEDDING_DIMENSIONS - 1] = 0.001;
        return normalise(vector);
      });
    },
  };
}
