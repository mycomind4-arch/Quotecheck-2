# Deploying QuoteCheck 2 to Cloudflare Workers

QuoteCheck 2 uses TanStack Start with Nitro's Cloudflare Workers module preset. The free release has no Workers AI binding, paid API dependency, or metered AI endpoint enabled.

## Build and deploy

Requires Node.js 22 or newer and a Cloudflare account with Workers access.

```bash
npm ci
npm run typecheck
npm test
npm run build
npx wrangler login
npx nitro deploy --prebuilt
```

The build creates the Worker bundle and generated Wrangler configuration under `.output/server`. PDF.js runtime assets are copied from the installed PDF.js package, while the Tesseract worker/WASM/language data are downloaded from a pinned original QuoteCheck commit and checksum-verified during `postinstall`. Both sets are self-hosted from the public asset bundle at runtime.

## Free-release service boundary

The standard workflow does not use Workers AI, a paid OCR API, a payment provider, or any other metered third-party service. The `/api/review` route is retained but returns an unavailable response; it is not exposed in the interface. Do not add an AI binding or paid API without an explicit product decision and cost review.

## Local development

```bash
npm install
npm run dev
```

The local preview uses Nitro and Wrangler against the generated Cloudflare Worker bundle. No remote AI binding is attached.

During a fresh install, Tesseract files are fetched from `https://raw.githubusercontent.com/mycomind4-arch/QuoteCheck/49174537f4d02c7b23f4e07a4f865413a026b902/` and verified against pinned SHA-256 checksums before being written to `public/`. PDF.js assets are copied from the installed `pdfjs-dist` package.

## Privacy notes

- Normal PDF parsing, OCR, deterministic analysis, viewing and report generation run in the browser.
- The PDF is not sent to the server for standard analysis.
- Quote text is not sent to a third-party AI service.
- Tesseract OCR runs locally. Its output is currently used by QuoteCheck's analysis engine; Lector's on-page text search currently indexes embedded PDF text only.
- The app does not currently provide cloud report storage or user accounts.
