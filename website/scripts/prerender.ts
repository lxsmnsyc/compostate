/**
 * Prerenders every page of the built site into static HTML. `vite build`
 * writes the server handler to `dist/server`. This calls it for each page and
 * writes the answer into `dist/client`, which is what Cloudflare Pages serves.
 * The client then hydrates the HTML.
 *
 * A doc at `/docs/api` is written to `docs/api.html`, which Pages serves at
 * `/docs/api`. Paths without a page get `404.html`.
 *
 * Usage: `node scripts/prerender.ts` after `vite build`. `pnpm build` runs it.
 */
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.join(import.meta.dirname, '..');
const CLIENT = path.join(ROOT, 'dist', 'client');
const SERVER = path.join(ROOT, 'dist', 'server', 'server.js');
const DOCS = path.join(ROOT, 'src', 'content', 'docs');
const DOC_FILE = /^([\w-]+)\.md$/;

interface Handler {
  handleRequest(
    request: Request,
    options?: { renderMode?: 'stream' | 'async' },
  ): Promise<Response>;
}

function isHandler(value: unknown): value is Handler {
  return (
    typeof value === 'object' &&
    value !== null &&
    'handleRequest' in value &&
    typeof value.handleRequest === 'function'
  );
}

/** Every page of the site, with the file it is written to. */
async function listPages(): Promise<{ path: string; file: string }[]> {
  const pages = [
    { path: '/', file: 'index.html' },
    { path: '/404', file: '404.html' },
  ];
  for (const name of await readdir(DOCS)) {
    const match = DOC_FILE.exec(name);
    if (match) {
      pages.push({ path: `/docs/${match[1]}`, file: `docs/${match[1]}.html` });
    }
  }
  return pages;
}

/** Renders one page and writes it to its file. */
async function prerenderPage(
  page: { path: string; file: string },
  render: Handler,
): Promise<void> {
  // `async` waits for every boundary, so the file holds the whole page and
  // no streaming scripts.
  const response = await render.handleRequest(
    new Request(new URL(page.path, 'http://localhost')),
    { renderMode: 'async' },
  );
  if (!response.ok) {
    throw new Error(
      `Prerendering ${page.path} failed: the handler answered ${response.status}`,
    );
  }
  const file = path.join(CLIENT, page.file);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, await response.text());
  process.stdout.write(`Wrote ${path.relative(ROOT, file)}\n`);
}

const handler: unknown = await import(pathToFileURL(SERVER).href);
if (!isHandler(handler)) {
  throw new TypeError(`${SERVER} has no handleRequest`);
}

const jobs: Promise<void>[] = [];
for (const page of await listPages()) {
  jobs.push(prerenderPage(page, handler));
}
await Promise.all(jobs);
