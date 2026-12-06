import { hydrate, render } from '@solidjs/web';
import App from './App';

const root = document.getElementById('root');
if (!root) {
  throw new Error('index.html has no #root element.');
}

// The build prerenders every page, so the client takes over the markup in
// place. The dev server sends an empty root, which the client fills.
if (root.firstElementChild) {
  hydrate(() => <App />, root);
} else {
  render(() => <App />, root);
}
