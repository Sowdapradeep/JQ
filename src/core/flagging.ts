import type { Db } from "./db";
import { flagForReview, type ReportTarget } from "./moderation";

/**
 * AI flagging: new Problems, Solutions and comments are checked; anything suspicious goes into
 * the admin queue marked as an AI flag, with the reason. Nothing is hidden automatically — the
 * content stays visible until an admin acts.
 *
 * Implementations: `ruleFlagger` (built in, no key, deterministic: also the test stand-in) and
 * the Claude-based flagger in src/server/ai.ts (used when ANTHROPIC_API_KEY is set).
 */
export interface FlagProvider {
  readonly name: string;
  check(text: string): Promise<{ flagged: boolean; reason: string }>;
}

const SPAM_WORDS = /\b(buy now|click here|free money|crypto giveaway|earn \$?\d+ (per|a) day|work from home and earn|whatsapp me|dm for price|limited offer)\b/i;
const ABUSE_WORDS = /\b(idiot|stupid people|shut up|kill yourself|scum)\b/i;

/**
 * Built-in checks for the obvious cases: link-stuffing, sales spam, shouting, repeated
 * characters, contact-harvesting and plain abuse. Real judgement comes from the Claude flagger.
 */
export const ruleFlagger: FlagProvider = {
  name: "rules-v1",
  async check(text) {
    const links = text.match(/https?:\/\//gi)?.length ?? 0;
    if (links >= 3) return { flagged: true, reason: `Contains ${links} links (possible spam).` };
    if (SPAM_WORDS.test(text)) return { flagged: true, reason: "Looks like sales or spam wording." };
    if (ABUSE_WORDS.test(text)) return { flagged: true, reason: "Contains abusive language." };
    const letters = text.replace(/[^A-Za-z]/g, "");
    if (letters.length >= 20 && letters === letters.toUpperCase()) return { flagged: true, reason: "Written entirely in capitals (shouting)." };
    if (/(.)\1{9,}/.test(text)) return { flagged: true, reason: "Long runs of the same character." };
    if ((text.match(/\+?\d[\d\s-]{8,}\d/g)?.length ?? 0) >= 2) return { flagged: true, reason: "Several phone numbers (possible contact harvesting)." };
    return { flagged: false, reason: "" };
  },
};

/** Checks one new piece of content and files an AI flag if needed. Returns whether it was flagged. */
export async function checkNewContent(db: Db, provider: FlagProvider, targetType: ReportTarget, targetId: string, text: string): Promise<boolean> {
  const verdict = await provider.check(text);
  if (verdict.flagged) await flagForReview(db, targetType, targetId, `AI check: ${verdict.reason || "flagged for review"}`);
  return verdict.flagged;
}
