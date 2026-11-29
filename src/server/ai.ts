import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { EMBEDDING_DIMENSIONS, wordEmbeddings, type EmbeddingProvider } from "@/core/embeddings";
import { checkNewContent, ruleFlagger, type FlagProvider } from "@/core/flagging";
import type { ReportTarget } from "@/core/moderation";
import { embedProblem } from "@/core/similarity";
import type { Db } from "@/core/db";

/**
 * Which AI services the app uses. Everything works with no keys at all (built-in providers);
 * setting a key switches to the real service. See docs/setup.md.
 *
 *   VOYAGE_API_KEY   embeddings by Voyage AI (meaning-matching for related Problems, duplicates, search)
 *   VOYAGE_MODEL     optional, default voyage-3.5
 *   ANTHROPIC_API_KEY  moderation by Claude (AI flagging of new posts); without it, built-in rules
 */
export function getEmbeddingProvider(): EmbeddingProvider {
  const key = process.env.VOYAGE_API_KEY;
  return key ? voyageEmbeddings(key, process.env.VOYAGE_MODEL || "voyage-3.5") : wordEmbeddings;
}

/** Voyage AI embeddings over its REST API. Vectors are requested at the size the database stores. */
function voyageEmbeddings(apiKey: string, model: string): EmbeddingProvider {
  return {
    model: `voyage:${model}:${EMBEDDING_DIMENSIONS}`,
    async embed(texts, purpose) {
      const res = await fetch("https://api.voyageai.com/v1/embeddings", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ input: texts, model, input_type: purpose, output_dimension: EMBEDDING_DIMENSIONS }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!res.ok) throw new Error(`Voyage embeddings failed: ${res.status}`);
      const body = (await res.json()) as { data: { embedding: number[]; index: number }[] };
      return body.data.sort((a, b) => a.index - b.index).map((d) => d.embedding);
    },
  };
}

/**
 * Embeds a Problem after it is posted or edited. Best effort: if the provider is down the Problem
 * is still saved, it just has no related Problems until `embedMissing` catches up (the sample-data
 * script runs it, and so does the next edit).
 */
export async function embedProblemSafely(db: Db, problemId: string): Promise<void> {
  try {
    await embedProblem(db, getEmbeddingProvider(), problemId);
  } catch (err) {
    console.error("Embedding failed; related Problems will catch up later.", err);
  }
}

// ---- AI flagging -------------------------------------------------------------------------------

const Verdict = z.object({
  flagged: z.boolean(),
  reason: z.string(),
});

const MODERATION_PROMPT = `You review new posts on Connectify, a public site where people describe real problems they face, say "I face this too", comment, and propose solutions.

Flag a post for a human moderator only if it is clearly one of: spam or advertising; a scam or fraud attempt; harassment, hate or threats; sexual content; personal data about someone else (phone numbers, addresses); or content that is plainly off-topic and harmful. Complaints, anger about a real problem, criticism of organisations and strong language about a situation are normal here and must NOT be flagged.

Return flagged=false with an empty reason, or flagged=true with one short sentence a moderator can act on.`;

/** Claude decides whether a post needs a human look. One small classification call per post. */
function claudeFlagger(client: Anthropic): FlagProvider {
  return {
    name: "claude",
    async check(text) {
      const response = await client.messages.parse({
        model: "claude-opus-5-5",
        max_tokens: 1024,
        output_config: { effort: "low", format: zodOutputFormat(Verdict) },
        system: MODERATION_PROMPT,
        messages: [{ role: "user", content: `<post>
${text.slice(0, 8000)}
</post>` }],
      });
      // A decline is itself a signal: send it to a person rather than letting it through unseen.
      if (response.stop_reason === "refusal") return { flagged: true, reason: "The AI check declined to assess this post; please review it." };
      const verdict = response.parsed_output;
      return verdict ? { flagged: verdict.flagged, reason: verdict.reason } : { flagged: false, reason: "" };
    },
  };
}

export function getFlagProvider(): FlagProvider {
  return process.env.ANTHROPIC_API_KEY ? claudeFlagger(new Anthropic()) : ruleFlagger;
}

/**
 * Checks new content after the response is sent. Best effort: if the AI service is down, the
 * built-in rules still run, and reports from people still work.
 */
export async function flagSafely(db: Db, targetType: ReportTarget, targetId: string, text: string): Promise<void> {
  try {
    await checkNewContent(db, getFlagProvider(), targetType, targetId, text);
  } catch (err) {
    console.error("AI flagging failed; falling back to the built-in rules.", err);
    await checkNewContent(db, ruleFlagger, targetType, targetId, text).catch(() => undefined);
  }
}
