import { createSignal } from 'solid-js';
import { version } from '../../../packages/compostate/package.json';

// State shared by the header and the pages. Each page load renders one
// tree, so module-level signals are enough here.

/** Whether the docs navigation drawer is open on small screens. */
export const [menuOpen, setMenuOpen] = createSignal(false);

/** Whether the search dialog is open. */
export const [searchOpen, setSearchOpen] = createSignal(false);

export const SITE_URL = 'https://compostate.pages.dev';
export const REPOSITORY_URL = 'https://github.com/lxsmnsyc/compostate';
export const NPM_URL = 'https://www.npmjs.com/package/compostate';

/** The version of compostate, like "1.0.1". */
export const VERSION = version;
