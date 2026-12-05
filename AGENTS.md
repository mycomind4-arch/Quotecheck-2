# QuoteCheck 2 project guidance

## Product and architecture
- QuoteCheck 2 is the new TanStack Start frontend for the existing QuoteCheck product.
- Reuse `src/lib/quotecheck-engine/` as the authoritative deterministic analysis engine. Do not replace it with AI-generated totals or simulated sample reports.
- Standard PDF extraction, OCR, analysis, report viewing, and report export run in the browser. Do not upload original PDFs for normal analysis.
- Optional AI review is a separate, explicit action. It sends extracted text only to the same-origin `/api/review` endpoint. The server reruns deterministic analysis and verifies AI evidence. AI must never change ledger totals or the score.
- Keep the project free-first. Do not add paid SaaS dependencies, payment providers, user tracking, or a mandatory account system without explicit approval.
- Keep the current editorial paper-and-red-pencil visual identity while making navigation, report actions, and evidence links genuinely functional.

## Frontend architecture
- The homepage is a long editorial landing page with section anchors.
- Keep illustrative sample data separate from real analysis output.
- Route-specific pages belong in `src/routes/`. Let TanStack generate `src/routeTree.gen.ts`; do not hand-edit that file.
- Keep browser-only PDF packages and worker setup out of SSR evaluation. Use the existing lazy browser-only PDF viewer wrapper.
- Keep all document URLs as local object URLs and revoke them when the viewer unmounts or the selected file changes.

## PDF and OCR assets
- PDF.js runtime and worker versions must match. Run `npm run postinstall` (or `npm install`) after changing `pdfjs-dist`. Tesseract assets are fetched from a pinned original QuoteCheck commit and verified by SHA-256 during install.
- Keep generated PDF.js assets under `public/pdfjs`, Tesseract assets under `public/tesseract`, and trained data under `public/tessdata`. These folders are intentionally gitignored and generated during `postinstall`; do not add their binary contents to Git.
- Lector search indexes text embedded in PDFs. It does not search the separate Tesseract OCR output yet. Do not promise searchable OCR highlights for image-only pages until that is implemented and tested.

## Quality gates
- Run `npm test`, `npm run typecheck`, and `npm run build` after meaningful changes.
- Add regression tests when changing ledger classification, arithmetic, reconciliation, or evidence verification.
- Never claim tests, production deployment, or external AI calls succeeded unless actually verified.
