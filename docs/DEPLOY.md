# Deploying QuoteCheck 2 to Cloudflare Workers

QuoteCheck 2 uses TanStack Start with Nitro's Cloudflare Workers module preset. The root `wrangler.jsonc` adds the optional Workers AI binding; Nitro merges it with the generated worker entry point and static asset configuration.

## Build and deploy

Requires Node.js 22 or newer and a Cloudflare account with Workers access.

```bash
npm install
npm run typecheck
npm test
npm run build
npx wrangler login
npx nitro deploy --prebuilt
```

The build creates the Worker bundle and generated Wrangler configuration under `.output/server`. PDF.js runtime assets are copied from the installed PDF.js package, while the Tesseract worker/WASM/language data are downloaded from a pinned original QuoteCheck commit and checksum-verified during `postinstall`. Both sets are self-hosted from the public asset bundle at runtime.

## Optional AI review

The Worker AI binding is declared in `wrangler.jsonc` as `AI`. The `/api/review` route returns a clear unavailable response when the binding is absent. Standard quote analysis does not require it.

AI review is a separate, user-initiated action. It sends extracted page text—not the original PDF—to the same-origin endpoint. The server reruns the deterministic analysis and validates proposed AI evidence against source text. The AI response cannot change the ledger or score.

The Worker config includes a native Cloudflare Rate Limiting binding for `/api/review`: 5 requests per minute per client IP, plus an in-isolate fallback. Cloudflare's native counters are approximate and location-local, not a strict global quota. If the Worker is later attached to a proxied custom domain, add a WAF rate-limiting rule as an additional edge control. For strict global quotas, use a Durable Object-backed limiter. Monitor Workers AI usage and configure account spending limits where available.

## Local development

```bash
npm install
npm run dev
```

The local Vite dev environment intentionally uses an empty Workers binding shim, so optional AI review reports as unavailable in ordinary Node-based dev. This avoids pretending that a Cloudflare AI service is configured locally. The production Worker uses the real runtime binding.

During a fresh install, Tesseract files are fetched from `https://raw.githubusercontent.com/mycomind4-arch/QuoteCheck/49174537f4d02c7b23f4e07a4f865413a026b902/` and verified against pinned SHA-256 checksums before being written to `public/`. PDF.js assets are copied from the installed `pdfjs-dist` package.

## Privacy notes

- Normal PDF parsing, OCR, deterministic analysis, viewing and report generation run in the browser.
- The PDF is not sent to the server for standard analysis.
- The original PDF is not sent for optional AI review; only extracted text is submitted after a deliberate click.
- Tesseract OCR runs locally. Its output is currently used by QuoteCheck's analysis engine; Lector's on-page text search currently indexes embedded PDF text only.
- The app does not currently provide cloud report storage or user accounts.
