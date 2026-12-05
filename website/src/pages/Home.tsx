import type { JSX } from '@solidjs/web';
import { For, onSettled } from 'solid-js';
import { Tab, TabGroup, TabList, TabPanel } from 'terracotta/tabs';
import resourceSource from 'virtual:demo-source/resource';
import showcase from 'virtual:showcase';
import CopyButton from '../components/CopyButton';
import Demo from '../components/Demo';
import { ArrowRightIcon, GithubIcon } from '../components/Icons';
import PageMeta from '../components/PageMeta';
import { mount as mountResource } from '../demos/resource';
import { FIRST_PAGE } from '../lib/docs';
import { mountTrace } from '../lib/hero-trace';
import {
  createInstallCommands,
  PACKAGE_MANAGERS,
  syncPackageManagerButtons,
} from '../lib/package-manager';
import { placeThumbs } from '../lib/thumb';
import { REPOSITORY_URL } from '../lib/ui';

const DESCRIPTION =
  'A small fine-grained reactivity library. Atoms, computed values and effects, with bindings for React, Preact and custom elements.';

const INSTALL_COMMANDS = createInstallCommands('compostate');

// Measured on the built package: every export of `compostate`, bundled and
// minified with rolldown, then gzipped at level 9.
const FACTS = [
  { value: '3.2 kB', label: 'Whole core, min + gzip' },
  { value: '0', label: 'Dependencies' },
  { value: '3', label: 'Bindings in one package' },
  { value: 'MIT', label: 'License' },
];

const FEATURES = [
  {
    title: 'Fewer reruns',
    body: 'An effect tracks what it reads, and reruns only when one of those values changes.',
    href: '/docs/concepts#effects',
  },
  {
    title: 'Updates that stop early',
    body: 'A computed that returns an equal value stops the update there.',
    href: '/docs/concepts#derived-values',
  },
  {
    title: 'One rerun per batch',
    body: 'Write several atoms in a batch, and each effect reruns once.',
    href: '/docs/concepts#batching-updates',
  },
  {
    title: 'No leaked effects',
    body: 'Stop a parent effect, and everything created inside it stops too.',
    href: '/docs/concepts#cleanups',
  },
  {
    title: 'Async without glue',
    body: 'Resources, suspense and the waitFor helpers handle promises in the graph.',
    href: '/docs/concurrency',
  },
  {
    title: 'Errors you can catch',
    body: 'Error boundaries catch throws from effects that rerun long after setup.',
    href: '/docs/concepts#error-boundaries',
  },
];

const ENTRY_POINTS = [
  {
    name: 'compostate',
    body: 'The reactive core and the concurrency helpers.',
    href: '/docs/api',
  },
  {
    name: 'compostate/react',
    body: 'defineComponent and useCompostateSetup for React.',
    href: '/docs/react',
  },
  {
    name: 'compostate/preact',
    body: 'The same bindings for Preact.',
    href: '/docs/react',
  },
  {
    name: 'compostate/element',
    body: 'define and setRenderer for custom elements.',
    href: '/docs/custom-elements',
  },
];

function InstallCommand(): JSX.Element {
  return (
    <div class="install">
      <span
        class="pills"
        data-thumb=""
        role="group"
        aria-label="Package manager"
      >
        <For each={PACKAGE_MANAGERS}>
          {manager => (
            <button
              type="button"
              class="pill"
              data-pm-option={manager}
              aria-pressed={manager === 'npm' ? 'true' : 'false'}
            >
              {manager}
            </button>
          )}
        </For>
      </span>
      <For each={PACKAGE_MANAGERS}>
        {manager => (
          <div class="install-line" data-pm-command={manager}>
            <code>{INSTALL_COMMANDS[manager]}</code>
            <CopyButton text={INSTALL_COMMANDS[manager]} />
          </div>
        )}
      </For>
    </div>
  );
}

/** One effect line of the hero trace, with its run count and last value. */
function TraceEffect(props: { id: string; reads: JSX.Element }): JSX.Element {
  return (
    <div class="trace-line" data-line={props.id}>
      <code>
        <span class="function">syncEffect</span>
        <span class="punctuation">{'(() => '}</span>
        <span class="function">log</span>
        <span class="punctuation">(</span>
        {props.reads}
        <span class="punctuation">))</span>
      </code>
      <span class="trace-value" />
      <span class="trace-runs" />
    </div>
  );
}

function call(name: string): JSX.Element {
  return (
    <>
      <span class="function">{name}</span>
      <span class="punctuation">()</span>
    </>
  );
}

/**
 * The hero visual: real atoms and effects. Each button writes, and each line
 * shows how often its code ran.
 */
function Trace(): JSX.Element {
  let root: HTMLDivElement | undefined;

  onSettled(() => (root ? mountTrace(root) : undefined));

  return (
    <div
      class="stage"
      ref={element => {
        root = element;
      }}
    >
      <div class="trace twinkleplop">
        <div class="trace-line">
          <code>
            <span class="keyword">const</span> a ={' '}
            <span class="function">atom</span>
            <span class="punctuation">(</span>
            <span class="number">1</span>
            <span class="punctuation">)</span>
          </code>
        </div>
        <div class="trace-line">
          <code>
            <span class="keyword">const</span> b ={' '}
            <span class="function">atom</span>
            <span class="punctuation">(</span>
            <span class="number">1</span>
            <span class="punctuation">)</span>
          </code>
        </div>
        <div class="trace-line" data-line="sum">
          <code>
            <span class="keyword">const</span> sum ={' '}
            <span class="function">computed</span>
            <span class="punctuation">{'(() => '}</span>
            {call('a')} <span class="operator">+</span> {call('b')}
            <span class="punctuation">)</span>
          </code>
          <span class="trace-value" />
          <span class="trace-runs" />
        </div>
        <TraceEffect id="logA" reads={call('a')} />
        <TraceEffect id="logB" reads={call('b')} />
        <TraceEffect id="logSum" reads={call('sum')} />
      </div>
      <div class="trace-actions" role="group" aria-label="Write">
        <button type="button" class="button" data-size="sm" data-write="a">
          <code>a(a() + 1)</code>
        </button>
        <button type="button" class="button" data-size="sm" data-write="b">
          <code>b(b() + 1)</code>
        </button>
        <button type="button" class="button" data-size="sm" data-write="both">
          <code>batch(both)</code>
        </button>
      </div>
    </div>
  );
}

function SectionHead(props: { id: string; title: string }): JSX.Element {
  return (
    <header class="section-head">
      <h2 class="row-title" id={props.id}>
        {props.title}
      </h2>
    </header>
  );
}

function Showcase(): JSX.Element {
  return (
    <TabGroup<string>
      class="tile showcase"
      horizontal={true}
      defaultValue={showcase[0].id}
      onChange={() => {
        requestAnimationFrame(() => {
          placeThumbs();
        });
      }}
    >
      <TabList class="pills" data-thumb="" aria-label="Example">
        <For each={showcase}>
          {example => (
            <Tab class="pill" value={example.id}>
              {example.label}
            </Tab>
          )}
        </For>
      </TabList>
      <For each={showcase}>
        {example => (
          <TabPanel class="showcase-panel" value={example.id}>
            <p class="showcase-description">{example.description}</p>
            <div class="showcase-grid">
              <div innerHTML={example.input} />
              <div class="showcase-output" innerHTML={example.output} />
            </div>
          </TabPanel>
        )}
      </For>
    </TabGroup>
  );
}

export default function Home(): JSX.Element {
  onSettled(() => {
    syncPackageManagerButtons();
    placeThumbs();
  });

  return (
    <div class="home">
      <PageMeta description={DESCRIPTION} />

      <section class="tile hero" data-tone="ink" aria-labelledby="hero-title">
        <div class="hero-copy">
          <h1 class="hero-title" id="hero-title">
            Write a value. Only its <em>readers</em> run.
          </h1>
          <p class="hero-tagline">
            compostate is a small reactive core of atoms, computed values and
            effects, with bindings for React, Preact and custom elements.
          </p>
          <div class="hero-actions">
            <a class="button" data-variant="primary" href={FIRST_PAGE.href}>
              Get started <ArrowRightIcon class="icon-arrow" />
            </a>
            <a
              class="button"
              data-variant="quiet"
              href={REPOSITORY_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <GithubIcon /> GitHub
            </a>
          </div>
          <InstallCommand />
        </div>
        <Trace />
      </section>

      <dl class="facts">
        <For each={FACTS}>
          {fact => (
            <div class="fact">
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          )}
        </For>
      </dl>

      <SectionHead id="async" title="Async values, no extra library" />
      <Demo title="Resource" code={resourceSource} mount={mountResource} />

      <SectionHead id="examples" title="Each example ran at build time" />
      <Showcase />

      <SectionHead id="features" title="What you get" />
      <ul class="features">
        <For each={FEATURES}>
          {feature => (
            <li class="feature">
              <a href={feature.href}>
                <h3 class="feature-title">{feature.title}</h3>
                <p class="feature-text">{feature.body}</p>
              </a>
            </li>
          )}
        </For>
      </ul>

      <SectionHead id="bindings" title="One install, every binding" />
      <ul class="features entries">
        <For each={ENTRY_POINTS}>
          {entry => (
            <li class="feature">
              <a href={entry.href}>
                <code class="entry-name">{entry.name}</code>
                <p class="feature-text">{entry.body}</p>
              </a>
            </li>
          )}
        </For>
      </ul>

      <section class="tile cta" data-tone="ink" aria-labelledby="cta-title">
        <div class="cta-copy">
          <h2 class="cta-title" id="cta-title">
            Write a value. Watch only what read it run.
          </h2>
          <InstallCommand />
        </div>
        <div class="hero-actions">
          <a class="button" data-variant="primary" href="/docs/quick-start">
            Quick start <ArrowRightIcon class="icon-arrow" />
          </a>
          <a class="button" data-variant="quiet" href="/docs/concepts">
            Concepts
          </a>
        </div>
      </section>
    </div>
  );
}
