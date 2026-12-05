# TanStack Start Starter — Source Separation Blueprint

Date: 2026-12-05
Source: mycomind4-arch/Quotecheck-2 (main)
Target: a separate, private MyComind starter; this document does not modify application code.

## Decision

Use Quotecheck-2 as a reference implementation for the TanStack Start bootstrap, not as the starter repository itself. The source has good framework patterns, but its build configuration and root route are product/vendor coupled. A clean starter should be created separately and receive only neutral infrastructure.

## Reusable patterns confirmed in source

| Source | Reusable value | Extraction treatment |
|---|---|---|
| `src/router.tsx` | `getRouter()`, generated route tree, typed router context, scroll restoration | Keep the per-request QueryClient pattern; export a typed router factory from the starter |
| `src/routes/__root.tsx` | Root route, HTML shell, HeadContent/Scripts, Outlet, QueryClientProvider, 404/error boundaries | Rebuild with generic metadata, neutral error reporting, configurable shell |
| `vitest.config.ts` | Vitest + React plugin, jsdom, path alias, setup file | Recreate in starter and keep test aliases aligned with Vite |
| `src/test/setup.ts` | Testing Library matchers and browser API shims | Keep only shims required by tests; document each shim |
| `tsconfig.json` | Strict TypeScript, bundler resolution, alias mapping | Keep strictness; remove product-only includes as appropriate |
| `eslint.config.js` | TypeScript, React Hooks, React Refresh, Prettier integration | Keep with generic ignore paths |
| `src/server.ts` | Custom TanStack Start server-entry wrapper and normalized SSR error response | Do not copy wholesale; retain only if the starter has a tested, hosting-neutral need for a custom entry |
| `src/styles.css` | Tailwind v4 import and theme-token mapping | Separate foundational reset/token layer from QuoteCheck marketing and product styles |

The router deliberately creates a new QueryClient inside `getRouter()`. Do not replace it with a module-global QueryClient in an SSR application; request data must not leak across users.

## Product/vendor coupling to remove

### Lovable-specific build integration

Current `vite.config.ts` imports `@lovable.dev/vite-tanstack-config`. Its comments state that this wrapper supplies TanStack Start, React, Tailwind, path aliases, React/TanStack dedupe, devtools, Nitro/Cloudflare defaults, environment injection, error logging, and sandbox host/port behavior.

That package is the largest starter portability blocker. Replace it with explicit, standard Vite plugins and configuration. Do not blindly recreate every hidden default: add only what the starter needs, and verify local dev, SSR build, preview, and deployment independently.

Suggested generic configuration responsibilities:
- TanStack Router plugin / file-route generation and TanStack Start integration
- React plugin
- Tailwind CSS Vite plugin
- tsconfig path resolution
- explicit server adapter / Nitro preset only when a deployment target is selected
- stable aliases and dependency deduplication only where required
- no editor-specific sandbox detection or telemetry

Pin compatible versions as a tested set. Do not independently float Vite, TanStack Start, and router-plugin versions without a passing CI matrix.

### Cloudflare-specific assumptions

The current Vite config aliases `cloudflare:workers` to `src/test/cloudflare-workers.ts` in non-production builds. The Vitest config also aliases this module. `wrangler.jsonc` declares the Cloudflare Worker name, AI binding, observability, compatibility date, and a product-specific rate-limit namespace.

In the starter:
- Keep the test shim in a Cloudflare adapter/test package, not in generic app bootstrap.
- Do not make generic UI or router packages import `cloudflare:workers`.
- Put Cloudflare deployment files in an optional adapter preset.
- Keep secrets and binding names in validated environment configuration; never commit credentials.
- Provide a no-Cloudflare local default so a fresh app can run without a Cloudflare account.

### Root route and error reporting

Current root route includes QuoteCheck title/description/author/Open Graph metadata, Google Fonts (Fraunces, DM Sans, JetBrains Mono, Caveat), favicon, and Lovable error reporting. The root error component calls `reportLovableError()`.

Replace with:
- neutral app name/description placeholders in one configuration module
- system-font defaults or a freely selectable theme font set
- generic favicon placeholder
- framework-level error boundary with console logging in development
- an optional `ErrorReporter` interface/adapter (no vendor dependency)
- a generic not-found page and recovery action

The custom `src/server.ts` wraps the TanStack server entry, handles captured errors, and converts a particular h3 error response into HTML. This is a specialized recovery implementation, not a required TanStack bootstrap. Do not copy it unless its supporting `error-capture` and `error-page` modules are also reviewed and a regression test demonstrates the need.

### Product code and visual design

Do not copy:
- `src/routes/index.tsx` or other QuoteCheck product routes
- `src/components/quotecheck/*`
- `src/lib/quotecheck-engine/*`
- quote-specific samples, analysis rules, AI prompts, reports, and marketing copy
- QuoteCheck branding and visual identity from `src/styles.css`

The current stylesheet mixes useful Tailwind/theme foundations with a large amount of product landing-page styling. Extract only the theme-token bridge and a small neutral reset. Source app-level visual tokens from the MyComind design-system candidate after its own license and package-boundary review.

## Proposed starter file layout

```text
mycomind-tanstack-starter/
  package.json
  vite.config.ts
  tsconfig.json
  eslint.config.js
  vitest.config.ts
  playwright.config.ts
  .env.example
  src/
    router.tsx
    routeTree.gen.ts          # generated; never hand-edit
    app-config.ts             # app name, description, optional theme
    routes/
      __root.tsx
      index.tsx               # small component showcase / health page
    lib/
      env.ts                  # Zod-validated public/server env split
      query-client.ts         # explicit query defaults and factory
      error-reporter.ts       # provider-neutral interface
    styles/
      tokens.css
      app.css
    test/
      setup.ts
  e2e/
    smoke.spec.ts
  README.md
  LICENSE
  THIRD_PARTY_NOTICES.md
```

The first starter should not include authentication, billing, AI providers, database, file storage, PDF, or Cloudflare bindings as mandatory dependencies. Those belong in optional, independently tested adapters/engines.

## Baseline dependency policy

Keep the starter intentionally small:
- React + React DOM
- TanStack Start + Router
- TanStack Query
- Vite and the official TanStack/React/Tailwind plugins
- TypeScript
- Zod for environment and boundary validation
- Tailwind CSS
- Vitest + Testing Library + jsdom
- Playwright as a development-only browser test dependency
- ESLint + Prettier

Do not add every component library to the base template. The existing `@mycomind/ui-components` package and Component Foundry should be consumed as packages/registries once their install contract is ready. Avoid duplicate primitive sets.

## Required acceptance gates for the starter

1. Fresh clone + clean package install succeeds without Lovable, Cloudflare credentials, Supabase credentials, Stripe, Lob, or any paid account.
2. `typecheck`, lint, unit tests, production build, and preview all pass in CI.
3. Browser smoke test loads the home page, follows a route, exercises a form, and verifies a not-found route.
4. SSR test proves two requests cannot see each other's QueryClient cache.
5. Environment validation fails clearly for missing required server values and never exposes server secrets to client bundles.
6. No QuoteCheck, MailMyPDF, Lovable, or Cloudflare product-specific identifiers remain in generic bootstrap files.
7. Every optional adapter has a documented install/uninstall path and does not contaminate the base app.
8. Lockfile and dependency versions are committed; license/provenance inventory is complete.

## Known unknowns before implementation

- The exact official TanStack Start + Vite plugin configuration must be checked against the versions selected for the new starter; do not assume the Lovable wrapper's undocumented defaults.
- Deployment adapter behavior needs a deliberate choice. Start with local Node-compatible preview, then add Cloudflare as an optional preset.
- The current repository's production build and tests are not being represented as independently rerun by this source inspection.
- The Mac local library is not currently accessible through the remote desktop connection, so no local package installation or filesystem edits have been performed.

## Next implementation sequence

1. Create a separate starter repository or dedicated branch explicitly intended for the starter; never change Quotecheck-2 product runtime as part of this extraction.
2. Scaffold the smallest official TanStack Start app using explicit Vite plugins and a neutral root route.
3. Add QueryClient factory, typed router context, generic error boundary, env schema, Vitest, and Playwright smoke test.
4. Run clean install, typecheck, tests, build, preview, and browser smoke tests in CI.
5. Only after the starter passes, integrate `@mycomind/ui-components` and one independently tested engine (PDF engine is the first candidate).


## Official TanStack Start Vite baseline checked 2026-12-05

The current official TanStack "Build a Project from Scratch" guide documents this minimal Vite plugin arrangement:

```ts
import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    tanstackStart(),
    viteReact(),
  ],
})
```

It also documents `resolve.tsconfigPaths: true` as a Vite option in this baseline. This is the appropriate neutral starting point; add Tailwind, test, and deployment integrations only after the bare app builds.

Official reference: https://tanstack.com/start/latest/docs/framework/react/build-from-scratch

The current official server-entry guide confirms that `src/server.ts` is automatically detected when present; otherwise TanStack Start uses its built-in server entry. A custom entry can be explicitly configured through the Start Vite plugin. This reinforces the decision not to copy QuoteCheck's custom error-normalizing server wrapper by default.

Official reference: https://tanstack.com/start/latest/docs/framework/react/guide/server-entry-point

Deployment remains a separate concern. The official hosting guide shows that Cloudflare uses `@cloudflare/vite-plugin` and Wrangler, while Nitro can target other runtimes. Therefore the starter should keep the core local build provider-neutral and maintain Cloudflare/Nitro deployment as separate presets rather than importing either into the default app.

Official reference: https://tanstack.com/start/latest/docs/framework/react/guide/hosting
