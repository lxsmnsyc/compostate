import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, type Plugin, type ResolvedConfig } from 'vite';

interface ServerEntry {
  PATHS: string[];
  renderPage(
    url: string,
    manifest: Record<string, unknown>,
  ): Promise<{ head: string; body: string }>;
}

const SERVER_ENTRY = 'src/entry-server.tsx';
const ROOT_ELEMENT = '<div id="root"></div>';
// The rendered page brings its own description, and a script that sets the
// title. The title also goes into the markup for readers without scripts.
const TEMPLATE_TITLE = /<title>[^<]*<\/title>/;
const TEMPLATE_DESCRIPTION = /\s*<meta\s+name="description"[^>]*\/>/;
const PAGE_TITLE = /<meta property="og:title" content="([^"]*)"/;
const HEAD_LINK = /<link [^>]*href="([^"]+)"[^>]*>/g;
// Any path no page matches renders the not-found page.
const NOT_FOUND_PATH = '/404';

/** `/` becomes `index.html`, `/docs/api` becomes `docs/api.html`. */
function toFileName(url: string): string {
  return url === '/' ? 'index.html' : `${url.slice(1)}.html`;
}

function fillTemplate(
  template: string,
  page: { head: string; body: string },
): string {
  const title = PAGE_TITLE.exec(page.head)?.[1];
  // Vite already linked the entry's styles and chunks.
  const head = page.head.replace(HEAD_LINK, (link, href: string) =>
    template.includes(`href="${href}"`) ? '' : link,
  );
  return template
    .replace(TEMPLATE_TITLE, title ? `<title>${title}</title>` : '$&')
    .replace(TEMPLATE_DESCRIPTION, '')
    .replace('</head>', `${head}</head>`)
    .replace(ROOT_ELEMENT, `<div id="root">${page.body}</div>`);
}

/**
 * Writes an HTML file for every page after the client build. It builds
 * `src/entry-server.tsx` for Node, renders each page with it into the built
 * `index.html`, and removes the server build. Docs pages are written as
 * `docs/<slug>.html`, which Cloudflare Pages serves at `/docs/<slug>`. The
 * not-found page goes to `404.html`.
 */
export default function prerender(): Plugin {
  let config: ResolvedConfig;

  return {
    name: 'compostate-prerender',
    apply: 'build',
    // Lazy routes find their chunks in the client build's manifest.
    config(_, env) {
      return env.isSsrBuild ? undefined : { build: { manifest: true } };
    },
    configResolved(resolved) {
      config = resolved;
    },
    async closeBundle() {
      // The server build loads this config too. Only the client build renders.
      if (config.build.ssr) {
        return;
      }
      const outDir = path.resolve(config.root, config.build.outDir);
      const serverDir = path.resolve(config.root, 'dist-server');
      const manifestFile = path.join(outDir, '.vite/manifest.json');
      await build({
        configFile: config.configFile,
        root: config.root,
        logLevel: 'warn',
        build: {
          ssr: SERVER_ENTRY,
          outDir: serverDir,
          emptyOutDir: true,
          rollupOptions: { output: { entryFileNames: 'entry-server.js' } },
        },
      });

      try {
        const entry = (await import(
          pathToFileURL(path.join(serverDir, 'entry-server.js')).href
        )) as ServerEntry;
        const template = await readFile(
          path.join(outDir, 'index.html'),
          'utf8',
        );
        const manifest = {
          ...(JSON.parse(await readFile(manifestFile, 'utf8')) as object),
          _base: config.base,
        };
        const pages = [{ url: NOT_FOUND_PATH, file: '404.html' }];
        for (const url of entry.PATHS) {
          pages.push({ url, file: toFileName(url) });
        }
        for (const page of pages) {
          const html = fillTemplate(
            template,
            await entry.renderPage(page.url, manifest),
          );
          const file = path.join(outDir, page.file);
          await mkdir(path.dirname(file), { recursive: true });
          await writeFile(file, html);
        }
        config.logger.info(`Prerendered ${pages.length} pages.`);
      } finally {
        // The site does not serve the manifest.
        await rm(path.join(outDir, '.vite'), { recursive: true, force: true });
        await rm(serverDir, { recursive: true, force: true });
      }
    },
  };
}
