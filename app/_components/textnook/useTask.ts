"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useWorker } from "#shared/ui";
import type { ReqOf, TaskReq, TaskRes } from "../../../lib/textnook/tasks.ts";
import { TIMED_OUT, withTimeout } from "../../../lib/textnook/timeout.ts";

/** Text longer than this is processed in a Web Worker so typing stays smooth. */
export const WORKER_THRESHOLD = 300_000;

export type TaskState<K extends keyof TaskRes> = {
  result: TaskRes[K] | null;
  busy: boolean;
  error: string | null;
  timedOut: boolean;
  cancel: () => void;
};

type Async<K extends keyof TaskRes> = { forReq: unknown; result: TaskRes[K] | null; error: string | null; timedOut: boolean };

/**
 * Runs a task for the current request. Small text runs straight away via the caller-supplied
 * `runLocal` (so each route bundles only its own engine); large text (or `alwaysWorker`) runs in a worker.
 * `req` and `runLocal` must be memoised/module-level by the caller.
 */
export function useTask<K extends keyof TaskRes>(
  req: ReqOf<K>,
  o: { alwaysWorker?: boolean; timeoutMs?: number; runLocal: (r: ReqOf<K>) => TaskRes[K] },
): TaskState<K> {
  const loose = req as TaskReq;
  const size = loose.text.length + ("text2" in loose ? loose.text2.length : 0);
  const viaWorker = !!o.alwaysWorker || size > WORKER_THRESHOLD;
  const { timeoutMs, runLocal } = o;

  const sync = useMemo(() => {
    if (viaWorker) return null;
    try {
      return { value: runLocal(req), error: null as string | null };
    } catch (e) {
      return { value: null, error: e instanceof Error ? e.message : String(e) };
    }
  }, [req, viaWorker, runLocal]);

  const worker = useWorker<TaskReq, TaskRes[K]>(() => new Worker(new URL("../../../lib/textnook/clean.worker.ts", import.meta.url)));
  const { run, cancel: cancelWorker } = worker;
  const [asyncState, setAsync] = useState<Async<K>>({ forReq: null, result: null, error: null, timedOut: false });

  useEffect(() => {
    if (!viaWorker) return;
    let stale = false;
    const timer = setTimeout(() => {
      const job = run(loose);
      const guarded = timeoutMs ? withTimeout(job, timeoutMs, cancelWorker) : job;
      guarded
        .then((v) => {
          if (stale) return;
          if (v === TIMED_OUT) setAsync({ forReq: req, result: null, error: null, timedOut: true });
          else setAsync({ forReq: req, result: v as TaskRes[K], error: null, timedOut: false });
        })
        .catch((e: unknown) => {
          if (stale) return;
          const message = e instanceof Error ? e.message : String(e);
          setAsync({ forReq: req, result: null, error: message === "Cancelled" ? "Cancelled." : message, timedOut: false });
        });
    }, 250);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [req, loose, viaWorker, run, cancelWorker, timeoutMs]);

  const cancel = useCallback(() => cancelWorker(), [cancelWorker]);

  if (!viaWorker) return { result: sync?.value ?? null, busy: false, error: sync?.error ?? null, timedOut: false, cancel };
  return {
    result: asyncState.result,
    busy: asyncState.forReq !== req,
    error: asyncState.error,
    timedOut: asyncState.timedOut,
    cancel,
  };
}
