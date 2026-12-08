import { extractJson, summaryIsGrounded, verifyAi, type AiResult } from "./ai-verify";
import { buildUserPrompt, MODELS, SYSTEM_PROMPT, type ModelSpec } from "./ai-prompt";
import type { Analysis } from "./types";

/** Minimal shape of the Workers AI binding we use. */
export interface AiBinding {
  run(
    model: string,
    input: Record<string, unknown>,
    options?: Record<string, unknown>,
  ): Promise<unknown>;
}

/** Pull the assistant text out of either OpenAI-style or Workers-AI-style responses. */
export function replyText(res: unknown): string {
  const r = res as Record<string, unknown> | null;
  if (!r) return "";
  const choices = r.choices as { message?: { content?: unknown }; text?: unknown }[] | undefined;
  const c0 = choices?.[0];
  const fromChoice = c0?.message?.content ?? c0?.text;
  if (typeof fromChoice === "string") return fromChoice;
  if (Array.isArray(fromChoice))
    return fromChoice
      .map((p) => (typeof p === "string" ? p : ((p as { text?: string })?.text ?? "")))
      .join("");
  if (typeof r.response === "string") return r.response;
  if (r.response && typeof r.response === "object") return JSON.stringify(r.response);
  if (typeof r.result === "string") return r.result;
  return "";
}

async function callModel(ai: AiBinding, spec: ModelSpec, a: Analysis): Promise<unknown | null> {
  const res = await ai.run(
    spec.id,
    {
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: buildUserPrompt(a) },
      ],
      temperature: 0.1,
      max_completion_tokens: 3000,
      response_format: { type: "json_object" },
      ...spec.params,
    },
    {},
  );
  return extractJson(replyText(res));
}

/** Try each model in order; a thrown error OR unparseable output moves on to the next. */
export async function aiReview(
  ai: AiBinding,
  a: Analysis,
  models: ModelSpec[] = MODELS,
): Promise<AiResult & { fallback: boolean }> {
  let raw: unknown | null = null;
  let used = models[0].id;
  let fallback = false;
  for (let i = 0; i < models.length && !raw; i++) {
    used = models[i].id;
    fallback = i > 0;
    try {
      raw = await callModel(ai, models[i], a);
    } catch (e) {
      console.error(`model ${models[i].id} failed`, (e as Error)?.message?.slice(0, 160));
    }
  }
  if (!raw || typeof raw !== "object") throw new Error("AI_UNAVAILABLE");

  const result = verifyAi(raw as Record<string, unknown>, a.pages, used, a.findings);

  // Drop the summary if it states any dollar figure we cannot account for.
  const allowed = new Set<number>([
    a.ledger.chargesCents,
    a.ledger.pretaxCents,
    a.ledger.taxCents,
    a.ledger.calculatedTotalCents,
    ...(a.ledger.printedTotalCents !== null ? [a.ledger.printedTotalCents] : []),
    ...a.rows.map((r) => r.cents),
  ]);
  if (result.summary && !summaryIsGrounded(result.summary, allowed, a.pages)) result.summary = null;

  return { ...result, fallback };
}
