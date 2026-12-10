// Helpers for keeping tool options in the URL query string (text itself is never put in the URL).

/** "1" is true, anything else is false. */
export const parseFlag = (s: string | undefined): boolean => s === "1";
export const flagValue = (b: boolean): string => (b ? "1" : "0");

/** Integer within [min, max]; falls back to `fallback` for anything that is not a number. */
export function parseInt2(s: string | undefined, fallback: number, min: number, max: number): number {
  if (s === undefined || s.trim() === "") return fallback;
  const n = Number(s);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

/** One of the allowed values, otherwise the fallback. */
export function parseChoice<T extends string>(s: string | undefined, allowed: readonly T[], fallback: T): T {
  return allowed.includes(s as T) ? (s as T) : fallback;
}

/** Stored when no switch is on, so that an empty set is not mistaken for "parameter missing" (which means the default). */
export const EMPTY_SET = "-";

/** A set of named switches stored as one comma-separated parameter ("trim,collapse"). */
export const parseSet = (s: string | undefined): Set<string> => new Set((s ?? "").split(",").filter((x) => x && x !== EMPTY_SET));
export const stringifySet = (set: Set<string>): string => (set.size ? [...set].sort().join(",") : EMPTY_SET);

/** Toggles one name in a stored set. */
export function toggleInSet(s: string | undefined, name: string, on: boolean): string {
  const set = parseSet(s);
  if (on) set.add(name);
  else set.delete(name);
  return stringifySet(set);
}

/** Splits a free-text list (comma, semicolon or new line separated) into trimmed, non-empty words. */
export const parseWordList = (s: string): string[] => s.split(/[,;\n]+/).map((w) => w.trim()).filter(Boolean);
