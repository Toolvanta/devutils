// Runs large text jobs off the main thread.

import { runTask, type TaskReq } from "./tasks.ts";

self.onmessage = (ev: MessageEvent<TaskReq>) => {
  try {
    const data = runTask(ev.data as never);
    (self as unknown as Worker).postMessage({ type: "result", data });
  } catch (e) {
    (self as unknown as Worker).postMessage({ type: "error", error: e instanceof Error ? e.message : String(e) });
  }
};
