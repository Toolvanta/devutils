// Time zones (IANA, via Intl), DST inspection, meeting overlap finder, RFC 5545 .ics export, and Hijri calendar.
import { dayNumber, weekdayFromDayNumber, type Ymd } from "./dates.ts";

export const FALLBACK_ZONES: string[] = [
  "UTC",
  "Africa/Cairo",
  "Africa/Casablanca",
  "Africa/Johannesburg",
  "Africa/Lagos",
  "Africa/Nairobi",
  "America/Anchorage",
  "America/Argentina/Buenos_Aires",
  "America/Bogota",
  "America/Chicago",
  "America/Denver",
  "America/Halifax",
  "America/Lima",
  "America/Los_Angeles",
  "America/Mexico_City",
  "America/New_York",
  "America/Phoenix",
  "America/Santiago",
  "America/Sao_Paulo",
  "America/St_Johns",
  "America/Toronto",
  "America/Vancouver",
  "Asia/Almaty",
  "Asia/Amman",
  "Asia/Baghdad",
  "Asia/Bahrain",
  "Asia/Baku",
  "Asia/Bangkok",
  "Asia/Beirut",
  "Asia/Colombo",
  "Asia/Dhaka",
  "Asia/Dubai",
  "Asia/Ho_Chi_Minh",
  "Asia/Hong_Kong",
  "Asia/Jakarta",
  "Asia/Jerusalem",
  "Asia/Kabul",
  "Asia/Karachi",
  "Asia/Kathmandu",
  "Asia/Kolkata",
  "Asia/Kuala_Lumpur",
  "Asia/Kuwait",
  "Asia/Manila",
  "Asia/Muscat",
  "Asia/Qatar",
  "Asia/Riyadh",
  "Asia/Seoul",
  "Asia/Shanghai",
  "Asia/Singapore",
  "Asia/Taipei",
  "Asia/Tashkent",
  "Asia/Tehran",
  "Asia/Tokyo",
  "Asia/Yangon",
  "Atlantic/Reykjavik",
  "Australia/Adelaide",
  "Australia/Brisbane",
  "Australia/Melbourne",
  "Australia/Perth",
  "Australia/Sydney",
  "Europe/Amsterdam",
  "Europe/Athens",
  "Europe/Berlin",
  "Europe/Brussels",
  "Europe/Bucharest",
  "Europe/Budapest",
  "Europe/Copenhagen",
  "Europe/Dublin",
  "Europe/Helsinki",
  "Europe/Istanbul",
  "Europe/Kyiv",
  "Europe/Lisbon",
  "Europe/London",
  "Europe/Madrid",
  "Europe/Moscow",
  "Europe/Oslo",
  "Europe/Paris",
  "Europe/Prague",
  "Europe/Rome",
  "Europe/Stockholm",
  "Europe/Vienna",
  "Europe/Warsaw",
  "Europe/Zurich",
  "Pacific/Auckland",
  "Pacific/Chatham",
  "Pacific/Fiji",
  "Pacific/Honolulu",
];

/** Legacy IANA / POSIX names that browsers sometimes return from resolvedOptions().timeZone. */
export const ZONE_ALIASES: Record<string, string> = {
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Rangoon": "Asia/Yangon",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Asia/Dacca": "Asia/Dhaka",
  "Asia/Thimbu": "Asia/Thimphu",
  "Asia/Ujung_Pandang": "Asia/Makassar",
  "Asia/Ashkhabad": "Asia/Ashgabat",
  "Asia/Chungking": "Asia/Shanghai",
  "Asia/Harbin": "Asia/Shanghai",
  "Asia/Macao": "Asia/Macau",
  "Europe/Kiev": "Europe/Kyiv",
  "Europe/Uzhgorod": "Europe/Kyiv",
  "Europe/Zaporozhye": "Europe/Kyiv",
  "America/Buenos_Aires": "America/Argentina/Buenos_Aires",
  "America/Catamarca": "America/Argentina/Catamarca",
  "America/Cordoba": "America/Argentina/Cordoba",
  "America/Jujuy": "America/Argentina/Jujuy",
  "America/Mendoza": "America/Argentina/Mendoza",
  "America/Indianapolis": "America/Indiana/Indianapolis",
  "America/Montreal": "America/Toronto",
  "Pacific/Truk": "Pacific/Chuuk",
  "Pacific/Ponape": "Pacific/Pohnpei",
  "US/Eastern": "America/New_York",
  "US/Central": "America/Chicago",
  "US/Mountain": "America/Denver",
  "US/Pacific": "America/Los_Angeles",
  "US/Alaska": "America/Anchorage",
  "US/Hawaii": "Pacific/Honolulu",
  "Etc/UTC": "UTC",
  "Etc/GMT": "UTC",
  GMT: "UTC",
};

export function isValidZone(zone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

/** Canonicalises legacy IANA zone aliases and ensures the result exists in `available` (or is valid). */
export function canonicalizeZone(zone: string, available?: string[]): string {
  const mapped = ZONE_ALIASES[zone] ?? zone;
  if (available && available.length > 0) {
    if (available.includes(mapped)) return mapped;
    if (available.includes(zone)) return zone;
    // Try case-insensitive match
    const low = mapped.toLowerCase();
    const ci = available.find((z) => z.toLowerCase() === low);
    if (ci) return ci;
  }
  return isValidZone(mapped) ? mapped : isValidZone(zone) ? zone : "UTC";
}

/** All IANA zones the browser knows (canonicalised, with fallback for older environments), always including UTC. */
export function allZones(): string[] {
  let raw: string[] = [];
  try {
    if (typeof Intl !== "undefined" && typeof Intl.supportedValuesOf === "function") {
      raw = Intl.supportedValuesOf("timeZone");
    }
  } catch {
    raw = [];
  }
  if (!raw.length) raw = [...FALLBACK_ZONES];
  const seen = new Set<string>(["UTC"]);
  const out = ["UTC"];
  for (const z of raw) {
    const canon = ZONE_ALIASES[z] ?? z;
    const picked = canon !== z && isValidZone(canon) ? canon : z;
    if (!seen.has(picked)) {
      seen.add(picked);
      out.push(picked);
    }
  }
  return out;
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();
function partsIn(utcMs: number, zone: string) {
  let fmt = fmtCache.get(zone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    fmtCache.set(zone, fmt);
  }
  const p: Record<string, number> = {};
  for (const x of fmt.formatToParts(utcMs)) if (x.type !== "literal") p[x.type] = Number(x.value);
  return { y: p.year, m: p.month, d: p.day, h: p.hour, min: p.minute, s: p.second };
}

/** Wall-clock time in a zone at an instant. */
export function wallTime(utcMs: number, zone: string) {
  const { s: _s, ...rest } = partsIn(utcMs, zone);
  return rest;
}

/** Zone offset from UTC in minutes at an instant (e.g. +300 for Asia/Karachi). */
export function offsetMinutes(utcMs: number, zone: string): number {
  const p = partsIn(utcMs, zone);
  const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
  return Math.round((asUtc - Math.floor(utcMs / 1000) * 1000) / 60_000);
}

/** Short time zone abbreviation at `utcMs`, e.g. "PKT", "EST", "EDT", "BST". */
const abbrCache = new Map<string, Intl.DateTimeFormat>();
export function zoneAbbreviation(utcMs: number, zone: string): string {
  let fmt = abbrCache.get(zone);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "short" });
    abbrCache.set(zone, fmt);
  }
  const part = fmt.formatToParts(utcMs).find((x) => x.type === "timeZoneName");
  return part?.value ?? formatOffset(offsetMinutes(utcMs, zone));
}

export type ZonedResolution = {
  utc: number;
  status: "exact" | "gap" | "overlap";
  resolvedWall: { y: number; m: number; d: number; h: number; min: number };
  altUtc?: number;
};

/**
 * Resolves a wall-clock time in a zone, explicitly reporting DST gaps (non-existent times)
 * and DST overlaps (ambiguous repeated times).
 */
export function zonedToUtcDetailed(
  y: number,
  m: number,
  d: number,
  h: number,
  min: number,
  zone: string,
): ZonedResolution {
  const wall = Date.UTC(y, m - 1, d, h, min);
  const before = wall - offsetMinutes(wall - 86_400_000, zone) * 60_000;
  const after = wall - offsetMinutes(wall + 86_400_000, zone) * 60_000;
  const candidates = [Math.min(before, after), Math.max(before, after)];
  const matches = candidates.filter((g) => g - wall + offsetMinutes(g, zone) * 60_000 === 0);

  if (matches.length === 2 && matches[0] !== matches[1]) {
    return {
      utc: matches[0],
      status: "overlap",
      resolvedWall: wallTime(matches[0], zone),
      altUtc: matches[1],
    };
  }
  if (matches.length >= 1) {
    return {
      utc: matches[0],
      status: "exact",
      resolvedWall: wallTime(matches[0], zone),
    };
  }
  // Gap: time does not exist; use offset before transition so clock moves forward.
  return {
    utc: before,
    status: "gap",
    resolvedWall: wallTime(before, zone),
  };
}

/**
 * Instant for a wall-clock time in a zone. In a DST gap (time that does not exist) the clock is
 * moved forward by the gap; in an overlap the earlier instant is used.
 */
export function zonedToUtc(y: number, m: number, d: number, h: number, min: number, zone: string): number {
  return zonedToUtcDetailed(y, m, d, h, min, zone).utc;
}

/** "+05:00" style label. */
export function formatOffset(minutes: number): string {
  const sign = minutes < 0 ? "-" : "+";
  const a = Math.abs(minutes);
  return `UTC${sign}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
}

export type DstTransitionInfo = {
  utcMs: number;
  direction: "spring" | "fall";
  offsetBefore: number;
  offsetAfter: number;
};

export type DstStatus = {
  observesDst: boolean;
  isDst: boolean;
  currentOffset: number;
  standardOffset: number;
  nextTransition: DstTransitionInfo | null;
};

/** Inspects whether `zone` observes DST at `utcMs` and finds the next transition within 370 days. */
export function dstStatus(utcMs: number, zone: string): DstStatus {
  const currentOffset = offsetMinutes(utcMs, zone);
  const w = wallTime(utcMs, zone);
  const jan = offsetMinutes(Date.UTC(w.y, 0, 1, 12, 0), zone);
  const jul = offsetMinutes(Date.UTC(w.y, 6, 1, 12, 0), zone);
  const standardOffset = Math.min(jan, jul);
  const observesDstByHalves = jan !== jul;

  // Scan day-by-day up to 370 days to detect next offset change (even if jan===jul in rare rule shifts)
  let prev = utcMs;
  let prevOff = currentOffset;
  let nextTransition: DstTransitionInfo | null = null;
  for (let day = 1; day <= 370; day++) {
    const t = utcMs + day * 86_400_000;
    const off = offsetMinutes(t, zone);
    if (off !== prevOff) {
      // Binary search down to minute precision
      let lo = prev;
      let hi = t;
      while (hi - lo > 60_000) {
        const mid = Math.floor((lo + hi) / 2);
        if (offsetMinutes(mid, zone) === prevOff) lo = mid;
        else hi = mid;
      }
      nextTransition = {
        utcMs: hi,
        direction: off > prevOff ? "spring" : "fall",
        offsetBefore: prevOff,
        offsetAfter: off,
      };
      break;
    }
    prev = t;
    prevOff = off;
  }

  const observesDst = observesDstByHalves || nextTransition !== null;
  const isDst = observesDst && currentOffset > standardOffset;
  return { observesDst, isDst, currentOffset, standardOffset, nextTransition };
}

const FRI_SAT_ZONES = new Set([
  "Asia/Dubai",
  "Asia/Riyadh",
  "Asia/Qatar",
  "Asia/Kuwait",
  "Asia/Bahrain",
  "Asia/Muscat",
  "Asia/Amman",
  "Africa/Cairo",
  "Asia/Damascus",
  "Asia/Baghdad",
]);
const FRI_ONLY_ZONES = new Set(["Asia/Tehran", "Asia/Kabul"]);

export function defaultWeekendForZone(zone: string): number[] {
  if (FRI_SAT_ZONES.has(zone)) return [5, 6];
  if (FRI_ONLY_ZONES.has(zone)) return [5];
  return [6, 0];
}

export type HourCell = { hour: number; minute: number; dayShift: number; kind: "work" | "edge" | "night" };

/**
 * Meeting grid: for each of the 24 hours of `date` in the base zone, the local hour in every zone.
 * work = 09-17, edge = 07-09 and 17-22, otherwise night.
 */
export function meetingGrid(date: Ymd, baseZone: string, zones: string[]) {
  const baseDay = dayNumber(date);
  return Array.from({ length: 24 }, (_, i) => {
    const utc = zonedToUtc(date.y, date.m, date.d, i, 0, baseZone);
    const cells = zones.map((z): HourCell => {
      const w = wallTime(utc, z);
      const kind = w.h >= 9 && w.h < 17 ? "work" : w.h >= 7 && w.h < 22 ? "edge" : "night";
      return { hour: w.h, minute: w.min, dayShift: dayNumber(w) - baseDay, kind };
    });
    return { utc, cells, allWork: cells.every((c) => c.kind === "work") };
  });
}

export type Participant = {
  id: string;
  zone: string;
  label?: string;
  workStart: number; // hour 0..23
  workEnd: number; // hour 1..24
  weekendDays?: number[];
};

export type ExtendedCell = {
  hour: number;
  minute: number;
  dayShift: number;
  isWeekend: boolean;
  kind: "work" | "edge" | "night" | "weekend";
};

export type ExtendedGridRow = {
  baseHour: number;
  utc: number;
  cells: ExtendedCell[];
  workCount: number;
  edgeCount: number;
  weekendCount: number;
  allWork: boolean;
  score: number;
};

function isHourInRange(h: number, start: number, end: number): boolean {
  if (start <= end) return h >= start && h < end;
  return h >= start || h < end;
}

export function meetingGridExtended(date: Ymd, baseZone: string, participants: Participant[]): ExtendedGridRow[] {
  const baseDay = dayNumber(date);
  return Array.from({ length: 24 }, (_, i) => {
    const utc = zonedToUtc(date.y, date.m, date.d, i, 0, baseZone);
    let workCount = 0;
    let edgeCount = 0;
    let weekendCount = 0;

    const cells = participants.map((p): ExtendedCell => {
      const w = wallTime(utc, p.zone);
      const localDayNum = dayNumber(w);
      const wd = weekdayFromDayNumber(localDayNum);
      const weekend = p.weekendDays ?? defaultWeekendForZone(p.zone);
      const isWeekend = weekend.includes(wd);

      let kind: ExtendedCell["kind"];
      if (isWeekend) {
        kind = "weekend";
        weekendCount++;
      } else if (isHourInRange(w.h, p.workStart, p.workEnd)) {
        kind = "work";
        workCount++;
      } else if (w.h >= Math.max(0, p.workStart - 2) && w.h < Math.min(24, p.workEnd + 4)) {
        kind = "edge";
        edgeCount++;
      } else {
        kind = "night";
      }

      return { hour: w.h, minute: w.min, dayShift: localDayNum - baseDay, isWeekend, kind };
    });

    const nightCount = participants.length - workCount - edgeCount - weekendCount;
    const score = workCount * 10 + edgeCount * 3 - nightCount * 6 - weekendCount * 8;
    return {
      baseHour: i,
      utc,
      cells,
      workCount,
      edgeCount,
      weekendCount,
      allWork: participants.length > 0 && workCount === participants.length,
      score,
    };
  });
}

export function bestOverlapSlots(rows: ExtendedGridRow[], limit = 3): ExtendedGridRow[] {
  return [...rows]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.workCount !== a.workCount) return b.workCount - a.workCount;
      // Tie-break closer to 11:00 base time
      return Math.abs(a.baseHour - 11) - Math.abs(b.baseHour - 11);
    })
    .slice(0, limit);
}

// ---------- RFC 5545 .ics & Google Calendar link ----------

function formatIcsUtc(utcMs: number): string {
  const d = new Date(utcMs);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/;/g, "\\;").replace(/,/g, "\\,");
}

/** Folds an iCalendar line at 75 octets per RFC 5545 §3.1. */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = "";
  let currentBytes = 0;
  for (const ch of line) {
    const b = encoder.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines begin with 1-byte space
    if (currentBytes + b > limit) {
      parts.push(current);
      current = ch;
      currentBytes = b;
    } else {
      current += ch;
      currentBytes += b;
    }
  }
  if (current) parts.push(current);
  return parts.join("\r\n ");
}

export function buildIcsEvent({
  title,
  startUtcMs,
  durationMinutes = 60,
  description = "",
  location = "",
  uid,
  nowMs = Date.now(),
}: {
  title: string;
  startUtcMs: number;
  durationMinutes?: number;
  description?: string;
  location?: string;
  uid?: string;
  nowMs?: number;
}): string {
  const endUtcMs = startUtcMs + Math.max(1, durationMinutes) * 60_000;
  const safeUid = uid ?? `datetools-${startUtcMs}@datetools.netlify.app`;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//DateTools//Meeting Planner//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escapeIcsText(safeUid)}`,
    `DTSTAMP:${formatIcsUtc(nowMs)}`,
    `DTSTART:${formatIcsUtc(startUtcMs)}`,
    `DTEND:${formatIcsUtc(endUtcMs)}`,
    `SUMMARY:${escapeIcsText(title)}`,
  ];
  if (description) lines.push(`DESCRIPTION:${escapeIcsText(description)}`);
  if (location) lines.push(`LOCATION:${escapeIcsText(location)}`);
  lines.push("END:VEVENT", "END:VCALENDAR");
  return `${lines.map(foldIcsLine).join("\r\n")}\r\n`;
}

export function buildGoogleCalendarUrl({
  title,
  startUtcMs,
  durationMinutes = 60,
  details = "",
}: {
  title: string;
  startUtcMs: number;
  durationMinutes?: number;
  details?: string;
}): string {
  const endUtcMs = startUtcMs + Math.max(1, durationMinutes) * 60_000;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${formatIcsUtc(startUtcMs)}/${formatIcsUtc(endUtcMs)}`,
  });
  if (details) params.set("details", details);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
