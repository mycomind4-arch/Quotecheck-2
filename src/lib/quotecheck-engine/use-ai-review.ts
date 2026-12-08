"use client";
import type { AiState, Analysis, Finding } from "./types";

export interface AiPayload {
  summary: string | null;
  findings: Finding[];
  questions: string[];
  rejected: number;
  model: string;
  fallback: boolean;
}

/** Ask the server for an AI second opinion. Never throws: failure degrades to an "unavailable" state. */
export async function requestAiReview(
  a: Analysis,
  signal?: AbortSignal,
): Promise<{ state: AiState; payload?: AiPayload }> {
  try {
    const res = await fetch("/api/review", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ pages: a.pages.map((p) => ({ lines: p.lines, ocr: p.ocr })) }),
      signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      const message =
        res.status === 429
          ? "You are going a little fast. Try again in a minute."
          : res.status === 413 || res.status === 400
            ? "This document is too large for AI review. The standard analysis above is complete."
            : "AI review is unavailable right now. The standard analysis above is complete.";
      return { state: { status: "unavailable", message } };
    }
    return {
      state: {
        status: "done",
        summary: data.summary,
        rejected: data.rejected,
        model: data.model,
        fallback: data.fallback,
      },
      payload: data,
    };
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return { state: { status: "idle" } };
    return {
      state: {
        status: "unavailable",
        message: "Could not reach the AI reviewer. The standard analysis above is complete.",
      },
    };
  }
}

/** Merge verified AI findings into an analysis. Score and ledger are untouched: AI never changes the math or the grade. */
export function mergeAi(a: Analysis, state: AiState, payload?: AiPayload): Analysis {
  if (!payload) return { ...a, ai: state };
  const existing = new Set(a.findings.map((f) => f.id));
  const findings = [...a.findings, ...payload.findings.filter((f) => !existing.has(f.id))];
  const order = { critical: 0, high: 1, medium: 2, low: 3, info: 4 } as const;
  findings.sort((x, y) => order[x.severity] - order[y.severity]);
  const questions = Array.from(new Set([...a.questions, ...payload.questions]));
  return { ...a, findings, questions, ai: state };
}
