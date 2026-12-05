import { useLocation } from '@solidjs/router';
import { type HeadTag, type JSX, useHead } from '@solidjs/web';
import { SITE_URL } from '../lib/ui';

const SITE = 'compostate';

function meta(key: string, props: Record<string, string>): HeadTag {
  return { tag: 'meta', key, props };
}

/**
 * Sets the page title and description, a canonical link and the Open Graph
 * tags. Each tag carries a key, so moving between pages replaces the tags
 * rather than adding to them.
 */
export default function PageMeta(props: {
  title?: string;
  description: string;
}): JSX.Element {
  const location = useLocation();
  useHead(() => {
    const title = props.title ? `${props.title} | ${SITE}` : SITE;
    const url = new URL(location.pathname, SITE_URL).href;
    return [
      { tag: 'title', key: 'title', props: { children: title } },
      meta('description', { name: 'description', content: props.description }),
      { tag: 'link', key: 'canonical', props: { rel: 'canonical', href: url } },
      meta('og:type', { property: 'og:type', content: 'website' }),
      meta('og:site_name', { property: 'og:site_name', content: SITE }),
      meta('og:title', { property: 'og:title', content: title }),
      meta('og:description', {
        property: 'og:description',
        content: props.description,
      }),
      meta('og:url', { property: 'og:url', content: url }),
    ];
  });
  return null;
}
