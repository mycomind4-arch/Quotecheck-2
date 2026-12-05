import { createFileRoute } from "@tanstack/react-router";
import { aiReview, type AiBinding } from "@/lib/quotecheck-engine/ai-review";
import { MAX_DOC_CHARS, MAX_PAGES } from "@/lib/quotecheck-engine/ai-prompt";
import { analyzePages } from "@/lib/quotecheck-engine/analyze";
import { allow } from "@/lib/quotecheck-engine/rate-limit";
import type { PageText } from "@/lib/quotecheck-engine/types";

const MAX_BODY_BYTES = 400_000;

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...headers },
  });

/** Validate untrusted client input into PageText[]; never trust shapes or sizes. */
function parsePages(body: unknown): PageText[] | null {
  const pages = (body as { pages?: unknown } | null)?.pages;
  if (!Array.isArray(pages) || pages.length === 0 || pages.length > MAX_PAGES) return null;

  let chars = 0;
  const out: PageText[] = [];
  for (let i = 0; i < pages.length; i++) {
    const page = pages[i] as { lines?: unknown; ocr?: unknown };
    if (!page || !Array.isArray(page.lines) || page.lines.length > 2000) return null;

    const lines: string[] = [];
    for (const line of page.lines) {
      if (typeof line !== "string") return null;
      const value = line.slice(0, 400);
      chars += value.length;
      if (chars > MAX_DOC_CHARS) return null;
      lines.push(value);
    }
    out.push({ page: i + 1, lines, ocr: page.ocr === true });
  }
  return out;
}

type WorkerRateLimiter = {
  limit(input: { key: string }): Promise<{ success: boolean }>;
};

async function getWorkerBindings(): Promise<{
  ai?: AiBinding;
  rateLimiter?: WorkerRateLimiter;
}> {
  try {
    // Cloudflare exposes Worker bindings through this runtime-only module.
    const workerRuntime = await import("cloudflare:workers");
    const bindings = workerRuntime.env as unknown as {
      AI?: AiBinding;
      QUOTECHECK_AI_LIMITER?: WorkerRateLimiter;
    };
    return { ai: bindings.AI, rateLimiter: bindings.QUOTECHECK_AI_LIMITER };
  } catch {
    // Local Node-based dev or preview may not have Workers bindings.
    return {};
  }
}

async function handlePost(request: Request): Promise<Response> {
  const ip =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "local";
  const bindings = await getWorkerBindings();
  if (bindings.rateLimiter) {
    try {
      // Cloudflare's native limiter is shared across isolates within a location.
      // Its counters are approximate and location-local; the local limiter below
      // remains a second, best-effort guard.
      const decision = await bindings.rateLimiter.limit({ key: ip });
      if (!decision.success) {
        return json(
          { error: "rate_limited", message: "Too many reviews. Please wait a moment." },
          429,
          { "Retry-After": "60" },
        );
      }
    } catch {
      // Fail closed if the configured production limiter is unavailable.
      return json(
        { error: "rate_limit_unavailable", message: "AI review is temporarily unavailable." },
        503,
      );
    }
  }

  const rateLimit = allow(ip);
  if (!rateLimit.ok) {
    return json(
      { error: "rate_limited", message: "Too many reviews. Please wait a moment." },
      429,
      { "Retry-After": String(rateLimit.retryAfter) },
    );
  }

  if (!(request.headers.get("content-type") ?? "").includes("application/json")) {
    return json({ error: "bad_request" }, 415);
  }

  // Browser requests must be same-origin. Reject cross-origin callers before reading a body.
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== new URL(request.url).origin) {
        return json({ error: "forbidden" }, 403);
      }
    } catch {
      return json({ error: "forbidden" }, 403);
    }
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return json({ error: "too_large", message: "Document is too large for AI review." }, 413);
  }

  // Enforce the cap while streaming, including requests without Content-Length.
  let body: unknown;
  try {
    if (!request.body) return json({ error: "bad_request" }, 400);
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        return json({ error: "too_large", message: "Document is too large for AI review." }, 413);
      }
      chunks.push(value);
    }

    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    body = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  const pages = parsePages(body);
  if (!pages) {
    return json(
      {
        error: "invalid_document",
        message: "Document text is missing or too large for AI review.",
      },
      400,
    );
  }

  const ai = bindings.ai;
  if (!ai) {
    return json(
      { error: "ai_unavailable", message: "AI review is not available in this environment." },
      503,
    );
  }

  // Re-run deterministic analysis server-side; the browser cannot dictate ledger or score context.
  const analysis = analyzePages("document", pages);
  try {
    const result = await aiReview(ai, analysis);
    return json({
      ok: true,
      summary: result.summary,
      findings: result.findings,
      questions: result.questions,
      rejected: result.rejected,
      model: result.model,
      fallback: result.fallback,
    });
  } catch (error) {
    // Never log document text or model prompts.
    console.error("QuoteCheck AI review failed", (error as Error)?.message);
    return json(
      {
        error: "ai_unavailable",
        message: "AI review is temporarily unavailable. Your standard results are unaffected.",
      },
      503,
    );
  }
}

export const Route = createFileRoute("/api/review")({
  server: {
    handlers: {
      POST: async ({ request }) => handlePost(request),
    },
  },
});
