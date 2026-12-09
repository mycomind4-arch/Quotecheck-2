# PDF Engine Extraction — Quality Gate

Date: 2026-12-05
Source: mycomind4-arch/Mail-A-PDF, packages/pdf-engine

## Assessment

The PDF engine is a strong extraction candidate because it has a framework-independent TypeScript package boundary, explicit public entry points, declaration output, a dedicated license file, provenance notices, and regression tests.

It is not yet ready to be declared independently production-verified. The source repository documents a successful GitHub Actions run for its 13 current tests, build, and typecheck. That is useful evidence for the source repository, but not proof of a clean second consumer or real-browser behavior.

## Verified package surface

Core entry point:
- Page operations: pageCount, mergePdfs, deletePages, rotatePages, movePage, movePages, insertBlankPage, insertPdf, extractPages, reorderPages, splitPages
- Forms: inspectFormFields, fillFormFields
- Images: imagesToPdf
- Text: extractPageText
- OCR: ocrPageText

Optional viewer entry point:
- mountPdfViewer
- PDF.js native viewer, annotation editor, undo/redo, find, save, destroy lifecycle

Runtime dependencies:
- pdf-lib
- pdfjs-dist
- tesseract.js

The core API is browser-first in places: text extraction/OCR require worker assets; OCR additionally requires browser canvas. The viewer requires DOM elements and PDF.js runtime assets.

## Existing test coverage found

- pages.test.ts: page ordering, rotation, blank insertion, split, deletion, extraction, merge size limit, merge ordering, PDF insertion.
- forms.test.ts: standard AcroForm inspection and filling.
- images.test.ts: unsupported image format and aggregate size limit.

The repository's reusable-engine document reports 13 regression tests and a passing GitHub Actions verification run covering npm install, tests, production build, and typecheck. The workflow file confirms those CI steps. The reported action run was not independently re-executed as part of this assessment.

## Gaps to close before promotion

1. Add tests for text extraction and invalid page indexes.
2. Add OCR tests using a browser-like canvas or a real browser fixture, including cleanup when rendering or OCR fails.
3. Add PDF.js viewer browser tests for load, page render, search, each annotation mode, undo/redo, save/reload, and destroy.
4. Add tests for outline and named-destination preservation through insert/extract/split, including deleted-page retargeting.
5. Add encrypted/password-protected PDF fixtures. Confirm every operation rejects unsupported encrypted inputs consistently. The shared loader passes `ignoreEncryption: true`, so behavior must be characterized rather than assumed.
6. Add malformed/corrupt PDF fixtures, large-file limits, and memory/worker lifecycle tests.
7. Add form edge cases: duplicate field names, unsupported fields, multi-select option lists, invalid option values, and field appearances in multiple viewers.
8. Add explicit validation tests for negative/out-of-range page indexes and non-integer values. Current normalization filters invalid selection indexes in several operations; document whether this silent behavior is intentional.
9. Build a minimal independent consumer that installs the package from a local tarball or workspace path, imports the core and viewer subpath, typechecks, and runs a browser smoke test.
10. Review the complete dependency and transitive-license inventory before any redistribution.

## Security and correctness cautions

- Do not describe this package as a secure redaction engine. Redaction is explicitly out of scope.
- Do not describe it as providing digital-signature validation, PDF/A conformance, or guaranteed repair of damaged PDFs.
- OCR is page-level recognition; searchable OCR output inside the viewer is not established.
- Treat PDF files as untrusted input. Add size, page-count, render-dimension, time, and worker resource limits at the consuming application boundary.
- Do not accept user-provided arbitrary worker or asset URLs without application-level origin controls.
- Preserve the GreatOSS/pdf-fable MIT attribution, PDF.js Apache-2.0 notice, pdf-lib MIT notice, and Tesseract.js Apache-2.0 notice.

## Promotion decision

**Candidate — not yet promoted.**

Keep Mail-A-PDF as the source of truth. Do not copy or fork the engine until the independent consumer gate is implemented. The first extraction should preserve its current package boundary and add missing tests rather than redesigning the API prematurely.
