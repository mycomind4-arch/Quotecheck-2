import { createFileRoute } from "@tanstack/react-router";

const json = (body: unknown, status = 503) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });

/** AI review is deliberately disabled in the free, browser-local release. */
export const Route = createFileRoute("/api/review")({
  server: {
    handlers: {
      POST: async () =>
        json({
          error: "ai_disabled",
          message:
            "AI review is disabled in this free release. Standard analysis remains available in your browser.",
        }),
    },
  },
});
