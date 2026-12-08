# QuoteCheck 2

A local-first contractor quote investigation app. The TanStack Start interface is backed by the original deterministic analysis engine. The free release uses no paid AI API, payment provider, or metered third-party service.

## Run locally

Requires Node.js 22 or newer.

```bash
npm ci
npm run dev
```

Useful checks:

```bash
npm test
npm run typecheck
npm run build
```

The development server prints the local URL. Quote analysis, OCR, comparison, PDF viewing, and report generation run locally in the browser.

## What is integrated

- **Original deterministic engine:** amount classification, integer-cent ledger, subtotal/tax/total reconciliation, trade checks, risk findings, confidence score, questions, and four-quote comparison.
- **Browser-local PDF processing:** PDF.js extraction and Tesseract OCR run in the browser. PDFs are not uploaded for standard analysis.
- **Evidence-aware reports:** findings retain the original extracted passage and page number. The viewer can search embedded PDF text and jump to a highlighted passage.
- **Real PDF viewer:** Lector renders the original PDF with page virtualization, selectable text, search, and highlight overlays.
- **Downloadable investigation report:** React PDF creates a multi-page report containing the score, findings, source excerpts, ledger, reconciliations, and questions.
- **Free, local-first operation:** the released workflow does not call a paid AI API or send quote text to a third-party AI service. Analysis, OCR, viewing, comparison, and report generation run in the browser.
- **Comparison:** up to four analyzed quotes can be compared side by side.

## Privacy boundaries

PDF extraction, OCR, deterministic analysis, document preview, comparison, and report generation run in the browser. The original PDF and extracted quote text are not sent to a third-party AI service.

Lector's text search uses text embedded in the PDF. Scanned-image pages are still processed by QuoteCheck's local OCR engine, but their OCR text is not yet injected into Lector's searchable text layer. On those pages, use the extracted evidence in the report and inspect the indicated page in the PDF viewer.

PDF.js worker, character maps, standard fonts, ICC profiles, and image decoders are self-hosted under `public/pdfjs`. Tesseract worker/WASM files and English language data are self-hosted under `public/tesseract` and `public/tessdata`. An npm `postinstall` script synchronizes the PDF.js assets from the installed package, keeping the worker version aligned.

## Main source locations

- `src/routes/index.tsx`: editorial homepage and upload workflow entry point.
- `src/routes/how-it-works.tsx`, `what-we-check.tsx`, `samples.tsx`, `faq.tsx`, `privacy.tsx`, `terms.tsx`, and `contact.tsx`: actual informational pages linked from the main navigation and footer.
- `src/routes/api.review.ts`: disabled AI-review endpoint stub; it returns HTTP 503 and does not process quote text.
- `src/components/quotecheck/quote-input.tsx`: upload, paste, local processing, multi-quote comparison.
- `src/components/quotecheck/lector-pdf-viewer.tsx`: browser-only viewer loader.
- `src/components/quotecheck/lector-pdf-viewer-inner.tsx`: Lector viewer and evidence search.
- `src/components/quotecheck/report-pdf.tsx`: downloadable report generator.
- `src/lib/quotecheck-engine/`: original analysis engine, PDF extraction, scoring, and regression tests.
- `scripts/sync-pdfjs-assets.mjs`: self-hosted PDF.js asset synchronization.
- `scripts/sync-tesseract-assets.mjs`: downloads and verifies the pinned Tesseract runtime assets during install.

## Third-party components

Lector and React PDF Renderer are MIT-licensed dependencies. Attribution is recorded in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md). The original BidReader MIT reference material, where retained, is identified separately in the source repository; QuoteCheck's arithmetic ledger is independently maintained and includes regression checks against subtotal double-counting.
