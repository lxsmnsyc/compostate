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
- The site deploys to Cloudflare Pages at https://compostate.pages.dev. The build settings live in the Cloudflare dashboard: build command `pnpm --filter compostate build && pnpm --filter compostate-website build`, output `website/dist`. `website/public/_headers` sets the cache headers. `vite build` prerenders every page (`website/plugins/prerender.ts` renders `src/entry-server.tsx`): `index.html`, `docs/<slug>.html` and `404.html`, which Pages serves for unknown paths. The client hydrates the prerendered markup. Components run on the server during the build, so browser APIs belong in `onSettled` or event handlers. Add a route to `PATHS` in `src/entry-server.tsx` when it is not a doc.
- The Vercel project (`website/vercel.json`) only redirects every path to https://compostate.pages.dev.

## Pull requests and releases

- Pull requests open as drafts. CI skips drafts and runs once they are marked ready.
- Add a changeset (`pnpm cs:add`) for any change users of the package see: `patch` for fixes, `minor` for new features. Skip it for tests, docs, CI and the website.
- The release workflow publishes from `main` with npm trusted publishing. Never publish by hand.

## Docs

- Write docs as if the current branch is published. No "not released yet" notes.
- Keep `README.md` and `packages/compostate/README.md` in step with the docs pages.
