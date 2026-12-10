"use client";

import { useSyncExternalStore } from "react";
import { allZones, canonicalizeZone } from "../../../lib/datetools/zones";

const emptySubscribe = () => () => {};
const EMPTY_ZONES: string[] = [];

let cachedLocalZone = "";
let cachedZoneList: string[] = [];

function ensureZoneSnapshots() {
  if (typeof window === "undefined") return;
  if (!cachedLocalZone) {
    const list = allZones();
    cachedZoneList = list;
    const rawZone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    cachedLocalZone = canonicalizeZone(rawZone, list);
  }
}

export function useClientZones(): { zones: string[]; localZone: string } {
  const localZone = useSyncExternalStore(
    emptySubscribe,
    () => {
      ensureZoneSnapshots();
      return cachedLocalZone || "UTC";
    },
    () => "UTC",
  );
  const zones = useSyncExternalStore(
    emptySubscribe,
    () => {
      ensureZoneSnapshots();
      return cachedZoneList;
    },
    () => EMPTY_ZONES,
  );
  return { zones, localZone };
}
