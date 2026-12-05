---
title: Concepts
description: Atoms, effects, derived values, batching, cleanups, error boundaries and contexts.
---

## Signals and atoms

Signals and atoms hold values that you can read and write. They are the source of reactivity in compostate.

```js
import { signal, atom } from 'compostate';

// With a signal
const [count, setCount] = signal(0);
console.log('Count', count()); // Logs 'Count 0'
setCount(count() + 100);

// With an atom
const total = atom(0);
console.log('Total', total()); // Logs 'Total 0'
total(total() + 100);
```

## Effects

An effect records every signal and atom it reads as a dependency. When a dependency changes, the effect runs again.

```js
import { signal, syncEffect } from 'compostate';

// Create a signal
const [count, setCount] = signal(0);

// Observe the signal
syncEffect(() => {
  console.log('Count:', count()); // Logs 'Count: 0'
});

// Update the count
setCount(100); // Logs 'Count: 100'
```

An effect rebuilds its dependencies on every run, so dependencies can be conditional.

```js
syncEffect(() => {
  if (someCond()) {
    // Subscribe to signalA: this effect will only evaluate
    // if signalA changes
    doSomething(signalA());
  } else {
    // Subscribe to signalB: this effect will only evaluate
    // if signalB changes
    doOthers(signalB());
  }
});
```

Use `untrack` to read a value without making it a dependency.

```js
import { untrack } from 'compostate';

syncEffect(() => {
  // This effect will access `someSignal` w/o subscribing
  const somePassiveSignal = untrack(() => someSignal());
});
```

`syncEffect` reruns synchronously when a dependency changes. `effect` defers every run, including the first, to the idle queue.

```js
import { effect, atom } from 'compostate';

const greeting = atom('Hello');
const receiver = atom('Alexis');

effect(() => {
  // The run is deferred, so this logs only after the
  // synchronous code ends.
  console.log(`${greeting()}, ${receiver()}!`);
});

greeting('Bonjour');
receiver('Compostate');

// Once the queue drains, this logs 'Bonjour, Compostate!' once.
setTimeout(() => {
  greeting('Hello');
  receiver('Alexis');
  // Once the queue drains, this logs 'Hello, Alexis!' once.
}, 1000);
```

## Derived values

A plain function that reads a signal or an atom is a derived value.

```js
const count = atom(0);
const squared = () => count() ** 2;

syncEffect(() => {
  console.log(squared()); // 0
});

count(4); // 16
```

A plain function reruns its readers even when it returns the same value.

```js
const message = atom('Hello');
const length = () => message().length;

syncEffect(() => {
  console.log('Length:', length()); // Length: 5
});

message('Aloha'); // Logs again with Length: 5
```

`computed` fixes this. It only passes a change on when its result changes.

```js
import { computed } from 'compostate';

const message = atom('Hello');
const length = computed(() => message().length);

syncEffect(() => {
  console.log('Length:', length()); // Length: 5
});

message('Aloha'); // Logs nothing
message('Bonjour'); // Length: 7
```

:::demo computed
The effect reruns only when `length()` returns a new number. Typing a letter in place of another changes nothing it reads.
:::

`computed` keeps the previous result and compares it with the new one. It reruns its dependents only when the two differ. Pass `isEqual` in the options to change the comparison.

> [!NOTE]
> `computed` is lazy. It evaluates when read, and only if a dependency changed.

> [!NOTE]
> A `computed` memoizes an error it throws. Every read throws it again until the value recomputes.

## Batching updates

An effect that reads several values reruns once for each write. `batch` groups the writes so that the effect reruns once, after the last one.

```js
import { syncEffect, atom, batch } from 'compostate';

const greeting = atom('Hello');
const receiver = atom('Alexis');

syncEffect(() => {
  console.log(`${greeting()}, ${receiver()}!`); // 'Hello, Alexis!'
});

// Without batching
greeting('Bonjour'); // 'Bonjour, Alexis!'
receiver('Compostate'); // 'Bonjour, Compostate!'

// With batching
batch(() => {
  greeting('Hello'); // Rerun deferred
  receiver('Alexis'); // Rerun deferred
}); // Logs 'Hello, Alexis!' once
```

:::demo batching
Without a batch the effect sees the first write before the second one lands. With one, it runs once with both.
:::

Writes inside a batch apply immediately. Only the reruns wait for the end of the batch. `batch` returns the callback's result.

`unbatch` opts out of the surrounding batch, so writes inside it rerun effects as they happen.

## Cleanups

`onCleanup` registers a function to run before the surrounding `syncEffect`, `effect` or `computed` reruns. Use it to undo side effects such as event listeners and requests.

```js
import { onCleanup } from 'compostate';

syncEffect(() => {
  const request = makeRequest(someSignal());

  onCleanup(() => {
    // Cancel the request when someSignal changes.
    request.cancel();
  });
});
```

Cleanups also run when you stop a `syncEffect` or `effect`.

```js
const stop = syncEffect(() => {
  onCleanup(() => {
    console.log('Stopped!');
  });
});

// ...
stop();
```

:::demo cleanup
Each run joins a room, and its cleanup leaves it. Stopping the effect runs the last cleanup.
:::

Effects and computations are cleanup boundaries. A boundary also cleans up everything created inside it, so an effect created inside another effect stops when the parent stops or reruns.

```js
const stop = syncEffect(() => {
  syncEffect(() => {
    onCleanup(() => {
      console.log('Stopped!');
    });
  });
});

// ...
stop();
```

`batchCleanup` creates a boundary of your own. It returns a function that runs every cleanup registered inside. `unbatchCleanup` runs a callback outside any boundary, so what it creates is not cleaned up with the parent.

## Error boundaries

Effects and computations rerun after your code has left a surrounding `try` block, so `try`-`catch` cannot catch their errors. `errorBoundary` takes the code to run and a handler. The handler receives any error thrown by the effects and computations created inside it.

```js
import { effect, errorBoundary } from 'compostate';

errorBoundary(
  () => {
    // Whenever the effect re-evaluation throws
    // the error boundary will be able to receive it.
    effect(() => doSomeUnsafeWork());
  },
  error => {
    console.error(error);
  },
);
```

An error boundary only catches errors from the effects and computations created
inside it. An error thrown directly by its own callback is not caught.

If the handler itself throws, both the new error and the original error are
forwarded to the parent `errorBoundary`.

A callback that runs later, such as a `setTimeout`, is outside the boundary. Use `captureError` to send its errors to the boundary:

```js
import { captureError } from 'compostate';

errorBoundary(
  () => {
    const capture = captureError();

    setTimeout(() => {
      try {
        doSomething();
      } catch (error) {
        capture(error);
      }
    });
  },
  error => {
    console.error(error);
  },
);
```

## Contexts

Contexts pass values down through function calls and effects without passing arguments.

```js
import {
  contextual,
  createContext,
  writeContext,
  readContext,
} from 'compostate';

// Create a context instance with a default value
const message = createContext('Hello World');

function log() {
  // Read the context value
  console.log(readContext(message));
}

// Create a context boundary
contextual(() => {
  // Write a context value
  writeContext(message, 'Ohayo Sekai');

  log(); // 'Ohayo Sekai'
});

log(); // 'Hello World'
```

Effects created inside `contextual` see the written value. `computed`, `deferred` and `resource` do not, so read a context outside them and pass the value in.

## Scheduling

`syncEffect` and `computed` run synchronously. `effect` and `deferred` run on an
idle queue instead, so they can be interrupted by more urgent work.

The queue is drained by `requestIdleCallback` when the host provides it, and by a
macro task otherwise. Call `flushIdle` to drain it right away.

```js
import { atom, effect, flushIdle } from 'compostate';

const count = atom(0);

effect(() => {
  console.log('Count:', count());
});

// Nothing has been logged yet.
flushIdle(); // Logs 'Count: 0'
```

`flushIdle` is mostly useful in tests and on the server, where there is no idle
time to wait for.

## Pulses

A pulse is a signal with no value. Reading it subscribes, and updating it
notifies every subscriber. Use it when you need to invalidate a computation
without storing anything.

```js
import { pulse, syncEffect } from 'compostate';

const [track, update] = pulse();

syncEffect(() => {
  track();
  console.log('Refreshed at', Date.now());
});

update(); // Logs again
```
