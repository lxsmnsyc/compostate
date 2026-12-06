import { type JSX, Loading } from '@solidjs/web';
import { onSettled } from 'solid-js';
import Drawer from './components/Drawer';
import Footer from './components/Footer';
import Header from './components/Header';
import Search from './components/Search';
import onCopyClick from './lib/copy';
import { onPackageManagerClick } from './lib/package-manager';
import { placeThumbs, watchThumbs } from './lib/thumb';
import Router from './router';
import './styles.css';

/** `url` is the page to render on the server. The client reads the location. */
export default function App(props: { url?: string }): JSX.Element {
  onSettled(() => {
    document.addEventListener('click', onCopyClick);
    document.addEventListener('click', onPackageManagerClick);
    placeThumbs();
    const stopThumbs = watchThumbs();
    return () => {
      document.removeEventListener('click', onCopyClick);
      document.removeEventListener('click', onPackageManagerClick);
      stopThumbs();
    };
  });

  return (
    <Router url={props.url}>
      {props => (
        <>
          <a class="skip" href="#main">
            Skip to content
          </a>
          <Header />
          {/* Pages load on demand. The boundary keeps the header and footer in
              place while only the page area waits. */}
          <main id="main" tabindex="-1">
            <Loading fallback={<div class="page-loading" />}>
              {props.children}
            </Loading>
          </main>
          <Footer />
          <Search />
          <Drawer />
        </>
      )}
    </Router>
  );
}
