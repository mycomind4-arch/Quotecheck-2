# MyComind Private Application Starter — Extraction Assessment

Date: 2026-12-05
Source repository: mycomind4-arch/Quotecheck-2
Branch: docs/mycomind-starter-extraction

## Purpose

This document records a non-destructive assessment of reusable foundations across the MyComind portfolio. It does not convert QuoteCheck into a generic starter and does not authorize copying product-specific code into this repository.

The target is a private, repeatable TanStack application foundation for the owner's projects.

## Verified source findings

### Quotecheck-2

The current package manifest confirms:

- React 19.2
- TanStack Start 1.168.61
- TanStack Router 1.170.42
- TanStack Query 5.101.1
- Vite 8.1.7
- Tailwind CSS 4.3.5
- Zod 4.6.7
- React Hook Form 7.71.2 and @hookform/resolvers 5.2.2
- Vitest 4.1.12, Testing Library, jsdom
- PDF.js, Tesseract.js, React PDF renderer
- A broad Radix UI component set

Important caveats:

- TanStack Form is not installed; the application uses React Hook Form.
- The Vite configuration depends on @lovable.dev/vite-tanstack-config. This is a vendor-specific integration and should not be copied into a provider-neutral starter without replacing it.
- The app's Vite setup includes Cloudflare-specific build/runtime assumptions and a local shim for cloudflare:workers.
- The root route contains QuoteCheck branding, metadata, styles, and error reporting. These need generic equivalents.
- The app is a product application, not a clean starter. Extract infrastructure selectively; do not copy its route tree or domain workflows wholesale.

### Mail-A-PDF

The repository contains a dedicated workspace package at packages/pdf-engine.

Package characteristics:

- Name: @mailapdf/pdf-engine
- Framework-independent TypeScript API
- Browser-first PDF operations
- Dependencies: pdf-lib, pdfjs-dist, tesseract.js
- Separate optional viewer entry point
- Declaration output and independent TypeScript build
- Unit tests for forms, images, and page operations

Documented capabilities:

- Merge, split, reorder, move, rotate, insert, extract, and delete pages
- AcroForm inspection and filling
- PNG/JPEG to PDF conversion
- Selectable text extraction and local OCR
- PDF.js viewer with annotation tools, undo/redo, find, serialization, save, and destroy lifecycle

Boundary and limitations documented by the source:

- No React, router, app CSS, mailing-provider, billing, or product workflow dependencies in the package boundary.
- Metadata editing, compression, password handling, redaction, digital signatures, PDF/A, and accessibility tooling are not included.
- OCR requires browser canvas and configured worker/assets.
- The engine is private and is intended to be independently verified before release.
- Provenance: page-operation code adapted from GreatOSS/pdf-fable under MIT; PDF.js is Apache-2.0. Preserve notices and review THIRD-PARTY-NOTICES before redistribution.

This is the strongest candidate for a standalone engine extraction. Keep its original source intact until a separate consumer test proves portability.

### MailMyPDF Platform

The repository contains a substantial package collection, including:

- packages/design-system
- packages/agent-runtime
- packages/core
- packages/documents
- packages/document-intelligence
- packages/intelligence
- packages/runtime
- packages/vertical-foundry
- workflow and audit tests

The design-system package is framework-agnostic and exposes design tokens, CSS tokens, and vertical theme configuration. It currently carries MailMyPDF naming and domain-specific theme names; rename only in a derived private package while preserving provenance and license requirements.

The repository has extensive test files, but package-level build/test status and runtime coupling have not yet been independently verified. Older PLATFORM_CURRENT_STATE.md documentation may be stale relative to the current tree.

### AccessForge

The repository contains extensive API and web test suites, authentication middleware/routes, token services, upload middleware, remediation lifecycle tests, document conformance checks, and CLI tests.

Promising extraction targets:

- Safe upload and URL-fetch policies
- Authentication and token patterns
- Document validation/conformance utilities
- Accessibility audit and reporting
- Test fixtures and regression harnesses

Do not copy the full application or assume its server services are drop-in packages. Inspect package boundaries and licenses first.

### TrustTrace

The repository contains Playwright configuration and E2E tests, storage utilities, redaction tests, URL security tests, and risk-engine tests.

Promising extraction targets:

- Playwright setup and E2E conventions
- URL safety and SSRF defenses
- Redaction and evidence handling patterns

### Atelier

Atelier is a React 18 / Vite 5 / Tailwind 3 / React Router 6 / Supabase application. It is useful as a reference for marketplace flows, Supabase patterns, and role-specific interfaces, but it is not the preferred TanStack starter.

## Recommended architecture

Create a separate private starter and engine workspace, not a fork of a product repository.

1. Generic TanStack Start starter:
   - React 19, TypeScript, TanStack Start/Router/Query
   - Vite configuration independent of Lovable-specific packages
   - Tailwind 4 and shared design tokens
   - Route context, query client, error boundaries, metadata defaults
   - Environment validation and provider-neutral configuration
   - Vitest + Testing Library + Playwright
   - Minimal demo routes, no QuoteCheck branding or business logic

2. Reusable packages:
   - @mycomind/ui-components (existing stable library)
   - @mycomind/pdf-engine (derived from Mail-A-PDF after independent consumer verification)
   - @mycomind/design-tokens (derived from MailMyPDF Platform design-system after neutralization)
   - @mycomind/document-intelligence (candidate, pending package-boundary audit)
   - @mycomind/quality-kit (Playwright, accessibility and regression harness, pending audit)

3. Optional adapters:
   - Supabase
   - Cloudflare Workers / D1 / R2
   - Generic REST/JSON APIs
   - Authentication providers

Keep provider integrations optional. No paid service should be required for a starter build.

## Promotion gates

No source is considered promoted merely because it compiles inside its original product.

Each extracted package must pass:

1. License and provenance review.
2. No product-specific imports or secrets.
3. Explicit public API and documented browser/server requirements.
4. Independent clean consumer install.
5. Typecheck and production build.
6. Unit and integration tests.
7. Browser interaction tests where applicable.
8. Accessibility and responsive checks for UI packages.
9. No unnecessary paid provider or account requirement.

## Immediate next steps

1. Inspect and test Mail-A-PDF's PDF engine from a clean consumer project.
2. Inspect Quotecheck-2 route/query bootstrap and replace Lovable-specific Vite configuration with a generic TanStack Start configuration in a separate starter.
3. Inspect MailMyPDF Platform package manifests and test commands to identify genuinely framework-neutral packages.
4. Audit AccessForge and TrustTrace package boundaries, dependencies, and licenses.
5. Build the generic starter only after the package boundaries are understood.

## Status

This is a source-level assessment based on GitHub repository manifests, trees, and selected source files. No package has been copied or published by this assessment. The local Mac engine directory has not been inspected because the Mac connection was unavailable.
