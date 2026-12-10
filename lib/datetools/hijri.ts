import { addDays, dayNumber, fromDayNumber, weekday, type Ymd } from "./dates.ts";

// ---------- Hijri (Umm al-Qura & Tabular Civil) ----------

export type HijriCalendarId = "islamic-umalqura" | "islamic-civil";

export const HIJRI_MONTHS = [
  "Muharram",
  "Safar",
  "Rabi al-Awwal",
  "Rabi al-Thani",
  "Jumada al-Ula",
  "Jumada al-Akhirah",
  "Rajab",
  "Shaban",
  "Ramadan",
  "Shawwal",
  "Dhu al-Qadah",
  "Dhu al-Hijjah",
];

export const HIJRI_MONTHS_AR = [
  "محرم",
  "صفر",
  "ربيع الأول",
  "ربيع الآخر",
  "جمادى الأولى",
  "جمادى الآخرة",
  "رجب",
  "شعبان",
  "رمضان",
  "شوال",
  "ذو القعدة",
  "ذو الحجة",
];

export const HIJRI_MONTHS_UR = [
  "محرم الحرام",
  "صفر المظفر",
  "ربیع الاول",
  "ربیع الثانی",
  "جمادی الاول",
  "جمادی الثانی",
  "رجب المرجب",
  "شعبان المعظم",
  "رمضان المبارک",
  "شوال المکرم",
  "ذوالقعدہ",
  "ذوالحجہ",
];

function makeHijriFormatter(calendar: HijriCalendarId) {
  return new Intl.DateTimeFormat(`en-u-ca-${calendar}`, {
    timeZone: "UTC",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
}

const hijriFormatters: Record<HijriCalendarId, Intl.DateTimeFormat> = {
  "islamic-umalqura": makeHijriFormatter("islamic-umalqura"),
  "islamic-civil": makeHijriFormatter("islamic-civil"),
};

const hijriMonthFmt = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { timeZone: "UTC", month: "long" });

/** Detects if the runtime supports the given Islamic ICU calendar (instead of silently returning Gregorian). */
export function isHijriCalendarSupported(calendar: HijriCalendarId = "islamic-umalqura"): boolean {
  try {
    const sample = Date.UTC(2024, 6, 7); // 1446-01-01 AH
    const parts = hijriFormatters[calendar].formatToParts(sample);
    const y = Number.parseInt(parts.find((x) => x.type === "year")?.value ?? "0", 10);
    return y >= 1400 && y <= 1500;
  } catch {
    return false;
  }
}

/** Algorithmic Kuwaiti/tabular civil Hijri fallback (works even if browser ICU lacks islamic calendars). */
function toTabularHijriFallback(date: Ymd): Ymd {
  const jd = dayNumber(date) + 2440588; // Julian day number at noon
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const m = Math.floor((24 * l) / 709);
  const d = l - Math.floor((709 * m) / 24);
  const y = 30 * n + j - 30;
  return { y, m, d };
}

function rawToHijri(date: Ymd, calendar: HijriCalendarId): Ymd {
  if (!isHijriCalendarSupported(calendar)) {
    return toTabularHijriFallback(date);
  }
  const p: Record<string, number> = {};
  for (const x of hijriFormatters[calendar].formatToParts(dayNumber(date) * 86_400_000)) {
    if (x.type === "year" || x.type === "month" || x.type === "day") p[x.type] = Number.parseInt(x.value, 10);
  }
  return { y: p.year, m: p.month, d: p.day };
}

export type HijriOptions = {
  calendar?: HijriCalendarId;
  adjustDays?: number;
};

export type HijriConversionResult = {
  hijri: Ymd;
  calendarUsed: HijriCalendarId;
  fallbackReason?: string;
};

/**
 * Gregorian -> Hijri with range guard (Umm al-Qura ICU covers ~1300-1600 AH),
 * silent-Gregorian-fallback protection, and optional moon-sighting adjustment (-2..+2 days).
 */
export function toHijriDetailed(date: Ymd, options: HijriOptions = {}): HijriConversionResult {
  const requested = options.calendar ?? "islamic-umalqura";
  const adjust = Math.trunc(options.adjustDays ?? 0);
  const shifted = adjust ? addDays(date, adjust) : date;

  let calendarUsed: HijriCalendarId = requested;
  let fallbackReason: string | undefined;

  if (!isHijriCalendarSupported(requested)) {
    calendarUsed = "islamic-civil";
    fallbackReason = "Your browser does not support ICU Islamic calendars; using built-in tabular calculation.";
  }

  let res = rawToHijri(shifted, calendarUsed);
  if (requested === "islamic-umalqura" && (res.y < 1300 || res.y > 1600)) {
    calendarUsed = "islamic-civil";
    res = rawToHijri(shifted, "islamic-civil");
    fallbackReason = "Umm al-Qura calendar covers 1300–1600 AH (~1882–2173 CE); switched to tabular civil calendar.";
  }

  return { hijri: res, calendarUsed, fallbackReason };
}

/** Gregorian -> Hijri (Umm al-Qura, as implemented by the browser's ICU). */
export function toHijri(date: Ymd): Ymd {
  return rawToHijri(date, "islamic-umalqura");
}

/** Hijri month name as the browser spells it. */
export function hijriMonthName(date: Ymd): string {
  if (!isHijriCalendarSupported("islamic-umalqura")) {
    return HIJRI_MONTHS[toHijri(date).m - 1] ?? "";
  }
  return hijriMonthFmt.format(dayNumber(date) * 86_400_000);
}

// 1 Muharram 1446 AH = 2024-07-07 (Umm al-Qura); a mean Hijri year is about 354.367 days.
const ANCHOR = dayNumber({ y: 2024, m: 7, d: 7 });

export type HijriToGregorianResult = {
  date: Ymd;
  calendarUsed: HijriCalendarId;
  fallbackReason?: string;
};

export function fromHijriDetailed(h: Ymd, options: HijriOptions = {}): HijriToGregorianResult | null {
  if (!Number.isInteger(h.y) || h.y < 1 || h.m < 1 || h.m > 12 || h.d < 1 || h.d > 30) return null;
  const requested = options.calendar ?? "islamic-umalqura";
  const adjust = Math.trunc(options.adjustDays ?? 0);

  let calendarUsed: HijriCalendarId = requested;
  let fallbackReason: string | undefined;

  if (!isHijriCalendarSupported(requested)) {
    calendarUsed = "islamic-civil";
    fallbackReason = "Your browser does not support ICU Islamic calendars; using built-in tabular calculation.";
  } else if (requested === "islamic-umalqura" && (h.y < 1300 || h.y > 1600)) {
    calendarUsed = "islamic-civil";
    fallbackReason = "Umm al-Qura calendar covers 1300–1600 AH (~1882–2173 CE); switched to tabular civil calendar.";
  }

  const est = Math.round(ANCHOR + (h.y - 1446) * 354.367 + (h.m - 1) * 29.53 + (h.d - 1));
  for (let off = 0; off <= 45; off++) {
    for (const n of off ? [est - off, est + off] : [est]) {
      const g = fromDayNumber(n);
      const x = rawToHijri(g, calendarUsed);
      if (x.y === h.y && x.m === h.m && x.d === h.d) {
        return {
          date: adjust ? addDays(g, -adjust) : g,
          calendarUsed,
          fallbackReason,
        };
      }
    }
  }
  return null;
}

/** Hijri -> Gregorian by searching dates near an estimate. Null when that Hijri date does not exist. */
export function fromHijri(h: Ymd): Ymd | null {
  return fromHijriDetailed(h, { calendar: "islamic-umalqura", adjustDays: 0 })?.date ?? null;
}

export type HijriMonthCell = {
  hijriDay: number;
  gregorian: Ymd;
  weekday: number;
};

/** Full Hijri month grid mapped to Gregorian dates (29 or 30 days). */
export function hijriMonthGrid(hy: number, hm: number, options: HijriOptions = {}): HijriMonthCell[] {
  const first = fromHijriDetailed({ y: hy, m: hm, d: 1 }, options);
  if (!first) return [];
  const startNum = dayNumber(first.date);
  const cells: HijriMonthCell[] = [];
  for (let d = 1; d <= 30; d++) {
    const g = fromDayNumber(startNum + d - 1);
    const check = toHijriDetailed(g, options).hijri;
    if (check.y !== hy || check.m !== hm) break;
    cells.push({ hijriDay: d, gregorian: g, weekday: weekday(g) });
  }
  return cells;
}

export type IslamicEvent = {
  name: string;
  hijri: Ymd;
  gregorian: Ymd;
};

const KEY_ISLAMIC_EVENTS: { name: string; m: number; d: number }[] = [
  { name: "Islamic New Year (1 Muharram)", m: 1, d: 1 },
  { name: "Day of Ashura (10 Muharram)", m: 1, d: 10 },
  { name: "Eid Milad-un-Nabi / Mawlid (12 Rabi al-Awwal)", m: 3, d: 12 },
  { name: "Isra and Mi'raj (27 Rajab)", m: 7, d: 27 },
  { name: "Shab-e-Barat (15 Shaban)", m: 8, d: 15 },
  { name: "First Day of Ramadan (1 Ramadan)", m: 9, d: 1 },
  { name: "Laylat al-Qadr (27 Ramadan, odd nights)", m: 9, d: 27 },
  { name: "Eid al-Fitr (1 Shawwal)", m: 10, d: 1 },
  { name: "Day of Arafah (9 Dhu al-Hijjah)", m: 12, d: 9 },
  { name: "Eid al-Adha (10 Dhu al-Hijjah)", m: 12, d: 10 },
];

export function islamicEventsForYear(hy: number, options: HijriOptions = {}): IslamicEvent[] {
  const events: IslamicEvent[] = [];
  for (const ev of KEY_ISLAMIC_EVENTS) {
    const res = fromHijriDetailed({ y: hy, m: ev.m, d: ev.d }, options);
    if (res) {
      events.push({ name: ev.name, hijri: { y: hy, m: ev.m, d: ev.d }, gregorian: res.date });
    }
  }
  return events;
}

/** Calculates lunar (Hijri) age between two Gregorian dates. */
export function hijriAge(birthGreg: Ymd, onGreg: Ymd, options: HijriOptions = {}) {
  if (dayNumber(birthGreg) > dayNumber(onGreg)) return null;
  const hb = toHijriDetailed(birthGreg, options).hijri;
  const ho = toHijriDetailed(onGreg, options).hijri;
  let years = ho.y - hb.y;
  let months = ho.m - hb.m;
  let days = ho.d - hb.d;

  if (days < 0) {
    months--;
    const prevMonth = ho.m === 1 ? 12 : ho.m - 1;
    const prevYear = ho.m === 1 ? ho.y - 1 : ho.y;
    const prevDays = hijriMonthGrid(prevYear, prevMonth, options).length || 29;
    days += prevDays;
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  return { years, months, days, birthHijri: hb, onHijri: ho };
}
