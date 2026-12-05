import { atom, batch, batchCleanup, computed, syncEffect } from 'compostate';

/**
 * The hero visual. It runs real compostate: two atoms, a computed sum and
 * three effects. Each line counts how often its callback ran, so a click
 * shows that only the code that read the written atom runs again.
 */

type LineId = 'sum' | 'logA' | 'logB' | 'logSum';

const FLASH_MS = 600;

function queryLine(root: HTMLElement, id: LineId): HTMLElement {
  const line = root.querySelector<HTMLElement>(`[data-line="${id}"]`);
  if (!line) {
    throw new Error(`The hero trace has no line "${id}".`);
  }
  return line;
}

export function mountTrace(root: HTMLElement): () => void {
  const timers = new Map<LineId, ReturnType<typeof setTimeout>>();
  const counts = new Map<LineId, number>();

  // Counts a run and flashes the line. The flash is a state, so a run during
  // the flash restarts it instead of stacking.
  function record(id: LineId, value: number): void {
    const line = queryLine(root, id);
    const count = (counts.get(id) ?? 0) + 1;
    counts.set(id, count);
    const runs = line.querySelector('.trace-runs');
    if (runs) {
      runs.textContent = count === 1 ? '1 run' : `${count} runs`;
    }
    const output = line.querySelector('.trace-value');
    if (output) {
      output.textContent = String(value);
    }
    line.dataset.state = 'ran';
    clearTimeout(timers.get(id));
    timers.set(
      id,
      setTimeout(() => {
        line.dataset.state = '';
      }, FLASH_MS),
    );
  }

  const dispose = batchCleanup(() => {
    const a = atom(1);
    const b = atom(1);
    const sum = computed(() => {
      const value = a() + b();
      record('sum', value);
      return value;
    });

    syncEffect(() => {
      record('logA', a());
    });
    syncEffect(() => {
      record('logB', b());
    });
    syncEffect(() => {
      record('logSum', sum());
    });

    const actions: Record<string, () => void> = {
      a: () => {
        a(a() + 1);
      },
      b: () => {
        b(b() + 1);
      },
      both: () => {
        batch(() => {
          a(a() + 1);
          b(b() + 1);
        });
      },
    };

    for (const button of root.querySelectorAll<HTMLButtonElement>(
      '[data-write]',
    )) {
      const action = actions[button.dataset.write ?? ''];
      if (action) {
        button.addEventListener('click', action);
      }
    }
  });

  // The first runs are not news: clear their flash at once.
  for (const line of root.querySelectorAll<HTMLElement>('[data-line]')) {
    line.dataset.state = '';
  }

  return () => {
    dispose();
    for (const timer of timers.values()) {
      clearTimeout(timer);
    }
  };
}
