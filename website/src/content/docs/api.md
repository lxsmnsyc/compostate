---
title: API reference
description: Every export of compostate, grouped by what it does.
---

Everything up to the bindings section is exported from `compostate`. Signatures are in TypeScript.

## Reactive values

### `atom(value, options?)`

```ts
function atom<T>(value: T, options?: { isEqual?: IsEqual<T> }): Atom<T>;
```

```js
const count = atom(0);
count(); // 0
count(1); // 1
```

Call an atom with no argument to read and with one argument to write. Writing returns the stored value.

Pass `options.isEqual` to control when a write counts as a change. The default
treats values as equal when they are the same reference, and treats `NaN` as
equal to itself. A write of an equal value does not notify subscribers.

### `signal(value, options?)`

```ts
function signal<T>(value: T, options?: { isEqual?: IsEqual<T> }): Signal<T>;
// Signal<T> = [() => T, (value: T | ((prev: T) => T)) => void]
```

```js
const [count, setCount] = signal(0);
setCount(prev => prev + 1);
```

The same unit of reactivity, split into a reader and a writer. The writer also
accepts a function that receives the previous value. Because of that, a signal
cannot hold a function as its value. Use an atom for that.

### `pulse()`

```ts
function pulse(): [track: () => void, update: () => void];
```

Creates a signal with no value. Call `track` to subscribe and `update` to notify every subscriber.

### `computed(compute, options?)`

```ts
function computed<T>(
  compute: (prev: Ref<T> | undefined) => T,
  options?: { isEqual?: IsEqual<T> },
): () => T;
```

Creates a derived value. It is lazy, so it only runs on the first read, and it
reruns only when one of its tracked dependencies changed.

The compute function receives the previous result as `{ value }`, or `undefined`
on the first run. Errors are memoized and rethrown on every read until the value
recomputes.

### `deferred(compute, options?)`

```ts
function deferred<T>(
  compute: (prev: Ref<T> | undefined) => T,
  options?: { isEqual?: IsEqual<T> },
): () => T;
```

Like `computed`, but recomputation is scheduled on the idle queue. Reads return
the previous value until the queue is drained.

### `resource(compute, options?)`

```ts
function resource<T>(
  compute: (prev: Ref<T> | undefined) => T | Promise<T>,
  options?: { isEqual?: IsEqual<T> },
): () => T;
```

Like `computed`, but the compute function may return a promise. See
[Concurrency](./concurrency.md).

## Effects

### `syncEffect(callback)`

```ts
function syncEffect(callback: () => void): () => void;
```

Runs the callback immediately and reruns it whenever a tracked dependency
changes. Returns a function that stops the effect.

### `effect(callback)`

```ts
function effect(callback: () => void): () => void;
```

The same, but every run, including the first, is scheduled on the idle queue.
Returns a function that stops the effect.

### `untrack(callback)`

```ts
function untrack<T>(callback: () => T): T;
```

Runs the callback without recording anything it reads as a dependency. Returns
the callback's result.

### `flushIdle()`

```ts
function flushIdle(): void;
```

Drains every pending deferred computation synchronously.

## Batching

### `batch(callback)`

```ts
function batch<T>(callback: () => T): T;
```

Groups the writes made inside the callback so that dependent effects rerun once
at the end. Writes still apply immediately, only the reruns are deferred.
Returns the callback's result. A nested `batch` joins the outer one.

### `unbatch(callback)`

```ts
function unbatch<T>(callback: () => T): T;
```

Opts out of the surrounding batch, so writes flush as they happen. Returns the
callback's result.

## Cleanups

### `onCleanup(callback)`

```ts
function onCleanup(callback: () => void): () => void;
```

Registers a callback on the nearest cleanup boundary. It runs before the
boundary reruns and when the boundary is disposed. Returns the callback.

Outside of a cleanup boundary it does nothing.

### `batchCleanup(callback)`

```ts
function batchCleanup(callback: () => void): () => void;
```

Runs the callback inside a new cleanup boundary. Returns a function that
disposes the boundary. Disposing runs every cleanup registered inside it,
including nested boundaries and effects.

### `unbatchCleanup(callback)`

```ts
function unbatchCleanup<T>(callback: () => T): T;
```

Runs the callback with no cleanup boundary, so nothing registered inside it is
tied to the enclosing boundary. Returns the callback's result.

## Error handling

### `errorBoundary(callback, handler)`

```ts
function errorBoundary<T>(
  callback: () => T,
  handler: (error: unknown) => void,
): T;
```

Runs the callback with `handler` installed as the error boundary. The handler
receives errors thrown by the effects and computations created inside the
callback. It does not receive errors thrown by the callback itself.

If the handler throws, both the new error and the original error are forwarded
to the parent boundary. With no parent boundary the error is rethrown.

Returns the callback's result.

### `captureError()`

```ts
function captureError(): (error: unknown) => void;
```

Returns a function that forwards an error to the boundary that was active when
`captureError` was called. Use it to route errors from callbacks that run
outside the boundary, such as a `setTimeout`.

## Context

### `createContext(defaultValue)`

```ts
function createContext<T>(defaultValue: T): Context<T>;
```

Creates a context instance.

### `contextual(callback)`

```ts
function contextual<T>(callback: () => T): T;
```

Runs the callback inside a new context tree. Returns the callback's result.

### `writeContext(context, value)`

```ts
function writeContext<T>(context: Context<T>, value: T): void;
```

Writes a value into the current context tree. It does nothing outside `contextual`.
The value is removed when the enclosing cleanup boundary is cleaned up.

### `readContext(context)`

```ts
function readContext<T>(context: Context<T>): T;
```

Reads the nearest written value, walking up the tree. Falls back to the default
value.

Contexts are visible to effects created inside the tree. They are not visible
inside `computed`, `deferred` or `resource`.

## Suspense

### `suspenseBoundary(callback, handler)`

```ts
function suspenseBoundary<T>(callback: () => T, handler: () => void): T;
```

Runs the callback with `handler` installed as the suspense boundary. The handler
is called whenever an effect created inside the callback reads a pending
resource. Returns the callback's result.

### `isPending(callback)`

```ts
function isPending<T>(callback: () => T): boolean;
```

Runs the callback and returns `true` when it threw a `ResourceNotReadyError`.

### `ResourceNotReadyError`

```ts
class ResourceNotReadyError<T> extends Error {
  readonly request: Promise<T>;
}
```

The error thrown by a pending read. Its `request` property is the promise that
is still in flight.

## Concurrency

`toResult`, `waitForNone`, `waitForAll`, `waitForAny` and `waitForRace` are
documented in [Concurrency](./concurrency.md).

## Bindings

The bindings are separate entry points. Each one has its own page.

- `compostate/react` and `compostate/preact` export `defineComponent`, `useCompostateSetup`, `onMounted`, `onUnmounted`, `onUpdated` and `onEffect`, and the types `CompositionContext` and `CompostateSetup`. See [React and Preact](./react.md).
- `compostate/element` exports `define`, `setRenderer`, `onConnected`, `onDisconnected`, `onAdopted` and `onUpdated`, and the types `Component`, `ComponentRender`, `ComponentSetup`, `DOMContext`, `PropObject` and `Renderer`. See [Custom elements](./custom-elements.md).

## Types

`Atom`, `AtomOptions`, `Cleanup`, `Computation`, `ComputedOptions`, `Context`,
`Effect`, `ErrorHandler`, `IsEqual`, `Pulse`, `Ref`, `ResourceComputation`,
`Result`, `ResultSignals`, `Signal`, `SignalOptions`, `SignalSetState`,
`SignalSetStateAction`, `SuspenseHandler`, `UnwrapSignal` and `UnwrapSignals`
are exported as types.
