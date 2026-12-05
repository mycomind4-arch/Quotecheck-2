# MailMyPDF Platform — Reusable Package Boundary Audit

Date: 2026-12-05
Repository: mycomind4-arch/mailmypdf-platform

## Finding

This repository contains multiple genuinely reusable, tested package candidates. It is not a clean standalone library suite yet. Several packages carry MailMyPDF namespace and workspace dependencies, and package-level license/provenance metadata needs review before reuse or publication.

## Packages inspected

| Package | Source evidence | Preliminary decision |
|---|---|---|
| @mailmypdf/design-system | Framework-neutral tokens, CSS custom properties, vertical themes; two Node tests | Strong extraction candidate; neutralize names and add token coverage |
| @mailmypdf/core | TypeScript package with tests and workspace manifest | Inspect API and dependencies before extraction |
| @mailmypdf/documents | Depends on core; document package tests | Candidate, but preserve dependency graph |
| @mailmypdf/intelligence | Depends on core and documents; broad evidence/fact/timeline/contradiction test suite | High-value domain engine; extract only after core/documents boundaries |
| @mailmypdf/document-intelligence | Depends on core/documents; document-intelligence tests | Candidate; inspect external services and model assumptions |
| @mailmypdf/runtime | Workflow registry, audit/idempotency/case lifecycle tests; no declared runtime dependencies in manifest | Promising candidate; inspect storage adapters and environment assumptions |
| @mailmypdf/agent-runtime | Depends on core/documents/intelligence; broad test suite | Later-stage candidate; has multiple internal package dependencies |

## Design-system details

The design system exports shared color, typography, spacing, radius, shadow, motion, layout and z-index tokens; a CSS token stylesheet; four vertical themes; and a getVerticalTheme() helper.

Tests verify theme presence, distinct accents, and selected shared token values.

It is not yet a neutral MyComind package. Its API contains MailMyPDF names and product-specific theme labels. A derivative package should use a neutral namespace and configurable themes, while retaining source provenance and all applicable license notices.

## Package-distribution blockers

Several manifests use workspace:* dependencies. That works inside the pnpm monorepo but is not, by itself, a portable external install contract. Each package intended for independent use needs correct published dependency versions or a documented monorepo install path; build output and declaration files that match exports; a clean pack/install smoke test; license and provenance fields/notices; explicit browser/server runtime requirements; and no accidental imports of product-only secrets, providers or configuration.

The package manifests inspected do not consistently declare a license field. Do not infer the license from a dependency or repository name; verify the applicable repository/package license and all adapted source notices.

## Recommendation

1. Extract the design tokens first as a small, low-coupling package after neutralizing names and expanding tests.
2. Audit core and documents together; do not separate them if their types/contracts are coupled.
3. Audit runtime as a distinct workflow/audit engine, especially its storage and persistence boundaries.
4. Treat intelligence and agent-runtime as later packages because they depend on internal packages and require more careful adapter boundaries.
5. Keep all original packages untouched. Build a separate MyComind-compatible derivative only after license review and independent-consumer tests.

## Verification limits

This is a source-level package-manifest and selected-test audit. No monorepo build, package test suite, or clean external installation was executed in this assessment. Test files exist; their existence is not a passing test result.
