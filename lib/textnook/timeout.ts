// Deadline wrapper for work that may never finish (catastrophic regex backtracking).

export const TIMED_OUT = Symbol("timed-out");

export type Timers = {
  set: (fn: () => void, ms: number) => unknown;
  clear: (id: unknown) => void;
};

const realTimers: Timers = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
};

/**
 * Resolves with the promise's value, or with TIMED_OUT after `ms`.
 * `onTimeout` runs once on timeout (e.g. terminate the worker). Timers are injectable for tests.
 */
export function withTimeout<T>(work: Promise<T>, ms: number, onTimeout: () => void, timers: Timers = realTimers): Promise<T | typeof TIMED_OUT> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const id = timers.set(() => {
      if (settled) return;
      settled = true;
      onTimeout();
      resolve(TIMED_OUT);
    }, ms);
    work.then(
      (v) => {
        if (settled) return;
        settled = true;
        timers.clear(id);
        resolve(v);
      },
      (e: unknown) => {
        if (settled) return;
        settled = true;
        timers.clear(id);
        reject(e);
      },
    );
  });
}
