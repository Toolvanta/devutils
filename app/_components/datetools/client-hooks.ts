"use client";

import { useSyncExternalStore } from "react";
import { formatYmd, toLocalInput, todayYmd } from "../../../lib/datetools/dates";

const emptySubscribe = () => () => {};

/** True on the client after mount; false during SSR/static export. */
export function useIsClient(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

let cachedTodayYmd = "";
let cachedLocalInput = "";

function ensureDateSnapshots() {
  if (typeof window === "undefined") return;
  if (!cachedTodayYmd) {
    const now = new Date();
    now.setSeconds(0, 0);
    cachedTodayYmd = formatYmd(todayYmd(now));
    cachedLocalInput = toLocalInput(now);
  }
}

export function useClientTodayYmd(fallback = "2026-01-01"): string {
  return useSyncExternalStore(
    emptySubscribe,
    () => {
      ensureDateSnapshots();
      return cachedTodayYmd || fallback;
    },
    () => fallback,
  );
}

export function useClientLocalInput(fallback = "2026-01-01T09:00"): string {
  return useSyncExternalStore(
    emptySubscribe,
    () => {
      ensureDateSnapshots();
      return cachedLocalInput || fallback;
    },
    () => fallback,
  );
}

// Shared ticking clock store (1-second interval while subscribed)
let nowMs = 0;
const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setInterval> | null = null;

function subscribeClock(cb: () => void) {
  if (typeof window !== "undefined" && nowMs === 0) nowMs = Date.now();
  clockListeners.add(cb);
  if (!clockTimer && typeof window !== "undefined") {
    clockTimer = setInterval(() => {
      nowMs = Date.now();
      clockListeners.forEach((fn) => fn());
    }, 1000);
  }
  return () => {
    clockListeners.delete(cb);
    if (clockListeners.size === 0 && clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

function getClockSnapshot() {
  if (typeof window !== "undefined" && nowMs === 0) nowMs = Date.now();
  return nowMs;
}

function getClockServerSnapshot() {
  return 0;
}

/** Live epoch milliseconds ticking every 1s on the client; returns 0 during SSR. */
export function useNowMs(): number {
  return useSyncExternalStore(subscribeClock, getClockSnapshot, getClockServerSnapshot);
}
