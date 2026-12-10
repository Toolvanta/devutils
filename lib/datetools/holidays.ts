// Public holiday preset generators for Pakistan, UK (England & Wales), and US Federal holidays.
import { addDays, daysInMonth, formatYmd, weekday, type Ymd } from "./dates.ts";
import { fromHijriDetailed, toHijriDetailed } from "./hijri.ts";

export type HolidayEntry = {
  date: string; // YYYY-MM-DD
  name: string;
  estimated?: boolean;
};

export type HolidayCountry = "pk" | "uk" | "us";

/** Anonymous Gregorian Easter Sunday algorithm (valid for any Gregorian year >= 1583). */
export function gregorianEaster(year: number): Ymd {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { y: year, m: month, d: day };
}

function nthWeekdayOfMonth(year: number, month: number, targetWd: number, nth: number): Ymd {
  const first = { y: year, m: month, d: 1 };
  const diff = (targetWd - weekday(first) + 7) % 7;
  return addDays(first, diff + (nth - 1) * 7);
}

function lastWeekdayOfMonth(year: number, month: number, targetWd: number): Ymd {
  const last = { y: year, m: month, d: daysInMonth(year, month) };
  const diff = (weekday(last) - targetWd + 7) % 7;
  return addDays(last, -diff);
}

function observedUs(d: Ymd): Ymd {
  const wd = weekday(d);
  if (wd === 6) return addDays(d, -1); // Saturday -> Friday
  if (wd === 0) return addDays(d, 1); // Sunday -> Monday
  return d;
}

function substituteUk(d: Ymd): Ymd {
  const wd = weekday(d);
  if (wd === 6) return addDays(d, 2); // Saturday -> Monday
  if (wd === 0) return addDays(d, 1); // Sunday -> Monday
  return d;
}

export function pakistanHolidays(year: number): HolidayEntry[] {
  const entries: HolidayEntry[] = [
    { date: formatYmd({ y: year, m: 2, d: 5 }), name: "Kashmir Solidarity Day" },
    { date: formatYmd({ y: year, m: 3, d: 23 }), name: "Pakistan Day" },
    { date: formatYmd({ y: year, m: 5, d: 1 }), name: "Labour Day" },
    { date: formatYmd({ y: year, m: 8, d: 14 }), name: "Independence Day" },
    { date: formatYmd({ y: year, m: 11, d: 9 }), name: "Iqbal Day" },
    { date: formatYmd({ y: year, m: 12, d: 25 }), name: "Quaid-e-Azam Day / Christmas" },
  ];

  // Islamic holidays occurring in this Gregorian year (check Hijri years overlapping Jan 1..Dec 31)
  const hStart = toHijriDetailed({ y: year, m: 1, d: 1 }).hijri.y;
  const hEnd = toHijriDetailed({ y: year, m: 12, d: 31 }).hijri.y;
  const islamicSpecs: { m: number; d: number; name: string }[] = [
    { m: 1, d: 9, name: "9th Muharram (Ashura Eve)" },
    { m: 1, d: 10, name: "10th Muharram (Ashura)" },
    { m: 3, d: 12, name: "Eid Milad-un-Nabi (12 Rabi al-Awwal)" },
    { m: 10, d: 1, name: "Eid al-Fitr Day 1" },
    { m: 10, d: 2, name: "Eid al-Fitr Day 2" },
    { m: 10, d: 3, name: "Eid al-Fitr Day 3" },
    { m: 12, d: 10, name: "Eid al-Adha Day 1" },
    { m: 12, d: 11, name: "Eid al-Adha Day 2" },
    { m: 12, d: 12, name: "Eid al-Adha Day 3" },
  ];

  for (let hy = hStart; hy <= hEnd; hy++) {
    for (const sp of islamicSpecs) {
      const g = fromHijriDetailed({ y: hy, m: sp.m, d: sp.d });
      if (g && g.date.y === year) {
        entries.push({ date: formatYmd(g.date), name: sp.name, estimated: true });
      }
    }
  }

  return entries.sort((a, b) => a.date.localeCompare(b.date));
}

export function ukHolidays(year: number): HolidayEntry[] {
  const easter = gregorianEaster(year);
  const christmas = { y: year, m: 12, d: 25 };
  const boxing = { y: year, m: 12, d: 26 };
  const xmasObs = substituteUk(christmas);
  let boxingObs = substituteUk(boxing);
  // If Dec 25 is Sat -> Dec 27 Mon, Dec 26 Sun -> Dec 28 Tue
  if (formatYmd(xmasObs) === formatYmd(boxingObs)) {
    boxingObs = addDays(xmasObs, 1);
  }

  const entries: HolidayEntry[] = [
    { date: formatYmd(substituteUk({ y: year, m: 1, d: 1 })), name: "New Year's Day" },
    { date: formatYmd(addDays(easter, -2)), name: "Good Friday" },
    { date: formatYmd(addDays(easter, 1)), name: "Easter Monday" },
    { date: formatYmd(nthWeekdayOfMonth(year, 5, 1, 1)), name: "Early May Bank Holiday" },
    { date: formatYmd(lastWeekdayOfMonth(year, 5, 1)), name: "Spring Bank Holiday" },
    { date: formatYmd(lastWeekdayOfMonth(year, 8, 1)), name: "Summer Bank Holiday" },
    { date: formatYmd(xmasObs), name: "Christmas Day" },
    { date: formatYmd(boxingObs), name: "Boxing Day" },
  ];
  return entries.sort((a, b) => a.date.localeCompare(b.date));
}

export function usHolidays(year: number): HolidayEntry[] {
  const entries: HolidayEntry[] = [
    { date: formatYmd(observedUs({ y: year, m: 1, d: 1 })), name: "New Year's Day" },
    { date: formatYmd(nthWeekdayOfMonth(year, 1, 1, 3)), name: "Martin Luther King Jr. Day" },
    { date: formatYmd(nthWeekdayOfMonth(year, 2, 1, 3)), name: "Presidents' Day" },
    { date: formatYmd(lastWeekdayOfMonth(year, 5, 1)), name: "Memorial Day" },
    { date: formatYmd(observedUs({ y: year, m: 6, d: 19 })), name: "Juneteenth" },
    { date: formatYmd(observedUs({ y: year, m: 7, d: 4 })), name: "Independence Day" },
    { date: formatYmd(nthWeekdayOfMonth(year, 9, 1, 1)), name: "Labor Day" },
    { date: formatYmd(nthWeekdayOfMonth(year, 10, 1, 2)), name: "Columbus Day" },
    { date: formatYmd(observedUs({ y: year, m: 11, d: 11 })), name: "Veterans Day" },
    { date: formatYmd(nthWeekdayOfMonth(year, 11, 4, 4)), name: "Thanksgiving Day" },
    { date: formatYmd(observedUs({ y: year, m: 12, d: 25 })), name: "Christmas Day" },
  ];
  return entries.sort((a, b) => a.date.localeCompare(b.date));
}

export function getHolidayPreset(country: HolidayCountry, years: number[]): HolidayEntry[] {
  const all = years.flatMap((y) => {
    if (country === "pk") return pakistanHolidays(y);
    if (country === "uk") return ukHolidays(y);
    return usHolidays(y);
  });
  const seen = new Set<string>();
  return all
    .filter((item) => {
      if (seen.has(item.date)) return false;
      seen.add(item.date);
      return true;
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}
