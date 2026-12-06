import {
  type AssetManifest,
  generateHydrationScript,
  renderToStream,
} from '@solidjs/web';
import App from './App';
import { PAGES } from './lib/docs';

/** Every path the build writes a page for. */
export const PATHS: string[] = ['/'];
for (const page of PAGES) {
  PATHS.push(page.href);
}

export interface RenderedPage {
  head: string;
  body: string;
}

/** Renders the page at `url`, waiting for every lazy route and boundary. */
export async function renderPage(
  url: string,
  manifest: AssetManifest,
): Promise<RenderedPage> {
  let head = '';
  const body = await renderToStream(() => <App url={url} />, {
    manifest,
    onHead(value) {
      head = value;
    },
  });
  // The bootstrap records events that fire before the client hydrates.
  return { head: generateHydrationScript() + head, body };
}
