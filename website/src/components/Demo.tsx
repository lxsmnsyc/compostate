import type { JSX } from '@solidjs/web';
import { createSignal, onSettled, Show } from 'solid-js';
import { Tab, TabGroup, TabList, TabPanel } from 'terracotta/tabs';
import { placeThumbs } from '../lib/thumb';
import CopyButton from './CopyButton';
import { ResetIcon } from './Icons';

/** Renders a demo into `root` and returns a function that tears it down. */
export type MountDemo = (root: HTMLElement) => () => void;

/**
 * Hands a demo an element of its own. Demos are framework free on purpose:
 * they show compostate, not whatever the site happens to be built with.
 */
function Island(props: { mount: MountDemo }): JSX.Element {
  let host: HTMLDivElement | undefined;

  onSettled(() => (host ? props.mount(host) : undefined));

  return <div class="demo-island" ref={element => (host = element)} />;
}

export interface DemoProps {
  title: string;
  /** The demo's source, highlighted at build time. */
  code: string;
  /** Rendered markdown. */
  caption?: string;
  mount: MountDemo;
}

/** Returns the plain text of highlighted HTML, for the copy button. */
function toPlainText(html: string): string {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content.textContent;
}

/**
 * A live example and its source. The example runs real compostate, so what it
 * shows is what the library does.
 */
export default function Demo(props: DemoProps): JSX.Element {
  // Bumping the key remounts the example with fresh state.
  const [key, setKey] = createSignal(1);
  const [source, setSource] = createSignal('');

  onSettled(() => {
    setSource(toPlainText(props.code));
  });

  return (
    <figure class="live">
      <TabGroup<string>
        horizontal={true}
        defaultValue="preview"
        onChange={() => {
          requestAnimationFrame(() => {
            placeThumbs();
          });
        }}
      >
        <div class="live-bar">
          <TabList
            class="pills"
            data-thumb=""
            aria-label={`${props.title} demo`}
          >
            <Tab class="pill" value="preview">
              Preview
            </Tab>
            <Tab class="pill" value="code">
              Code
            </Tab>
          </TabList>
          <span class="live-title">{props.title}</span>
          <button
            type="button"
            class="icon-button"
            data-size="sm"
            aria-label="Start the example over"
            title="Start the example over"
            onClick={() => {
              setKey(value => value + 1);
            }}
          >
            <ResetIcon />
          </button>
          <CopyButton text={source()} />
        </div>
        <TabPanel class="live-output" value="preview">
          <Show when={key()} keyed>
            <Island mount={props.mount} />
          </Show>
        </TabPanel>
        <TabPanel class="live-code" value="code">
          {/* Highlighted during the build, so no highlighter ships to the browser. */}
          <div innerHTML={props.code} />
        </TabPanel>
      </TabGroup>
      <Show when={props.caption}>
        {caption => <figcaption class="live-caption" innerHTML={caption()} />}
      </Show>
    </figure>
  );
}
