# compostate

pnpm monorepo. Node 22 or later, pnpm from `packageManager` in `package.json`.

## Layout

- `packages/compostate`: the library. Entry points `.` (core and concurrency helpers), `./react`, `./preact` and `./element`. React and Preact are optional peer dependencies.
- `examples/`: Vite apps for custom elements, React and Preact.
- `website`: the docs site and landing page (Vite, Solid 2, terracotta). Pages are in `website/src/content/docs`, the sidebar in `website/src/content/sidebar.ts`, live demos in `website/src/demos`.

`packages/compostate/src`:

- `core/`: the reactive graph (`graph.ts`), owners, scheduler, contexts, error and cleanup boundaries, suspense.
- `extra/concurrency.ts`: resources and the `waitFor*` helpers.
- `react/`, `preact/`: `defineComponent` and `useCompostateSetup`. The two folders mirror each other; change both.
- `element/`: `define` and `setRenderer` for custom elements.

## Build and test

The website and the examples import the built `dist`, so build the library first and after every change to it.

```bash
pnpm --filter compostate build
cd packages/compostate && npx vitest run
```

- tsdown builds two copies: `dist/dev` (export condition `development`, `PROD` false) and `dist` (production).
- `test/model` holds model-based tests: `spec.ts` is the model, `oracle.ts` the reference, `harness.ts` runs commands against both. Add a command there when a core behavior changes.
- `pnpm run type-check` and `pnpm --filter compostate-website run type-check` type-check the library and the site.

## Lint and format

- `pnpm run lint` (oxlint, type-aware) and `pnpm run format:check` (oxfmt) run in CI. Run them on the files you changed.
- Follow the repo's TypeScript style: for-of loops instead of callback Array methods, function declarations whose names start with a verb.

## Website

- The site follows the Banig design system (`../banig` next to this checkout) with the `green` accent preset. Tokens live between `tokens:start` and `tokens:end` in `website/src/styles.css`. Write styles against tokens only; a raw hex value outside that block is a bug.
- The site deploys to Cloudflare Pages at https://compostate.pages.dev. The build settings live in the Cloudflare dashboard: build command `pnpm --filter compostate build && pnpm --filter compostate-website build`, output `website/dist/client`, environment variable `NODE_VERSION=24` (the prerender script is TypeScript that Node runs directly). `website/public/_headers` sets the cache headers.
- Pages are server-rendered with Solid's start mode (`src/Document.tsx` around `src/App.tsx`) and hydrated in the browser. `vite build` writes the client to `dist/client` and the server handler to `dist/server`, then `website/scripts/prerender.ts` renders `index.html`, `docs/<slug>.html` and `404.html` into `dist/client`. Pages serves `docs/<slug>.html` at `/docs/<slug>` and `404.html` for unknown paths. Code that runs during render must be SSR-safe: browser APIs belong in `onSettled` or event handlers, and the first client render must match the server's. Add a path to `listPages` in the prerender script for a page that is not a doc.
- The Vercel project (`website/vercel.json`) only redirects every path to https://compostate.pages.dev.

## Pull requests and releases

- Pull requests open as drafts. CI skips drafts and runs once they are marked ready.
- Add a changeset (`pnpm cs:add`) for any change users of the package see: `patch` for fixes, `minor` for new features. Skip it for tests, docs, CI and the website.
- The release workflow publishes from `main` with npm trusted publishing. Never publish by hand.

## Docs

- Write docs as if the current branch is published. No "not released yet" notes.
- Keep `README.md` and `packages/compostate/README.md` in step with the docs pages.
