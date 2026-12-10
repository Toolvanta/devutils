// Calendar maths on plain y/m/d dates. Day counts use UTC day numbers so DST never shifts them.

export type Ymd = { y: number; m: number; d: number }; // m is 1-12

const DAY_MS = 86_400_000;
const pad = (n: number, len = 2) => String(n).padStart(len, "0");

/** "2024-02-29" -> {y,m,d}, or null if not a real date. */
export function parseYmd(text: string): Ymd | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!m) return null;
  const v = { y: +m[1], m: +m[2], d: +m[3] };
  return v.m >= 1 && v.m <= 12 && v.d >= 1 && v.d <= daysInMonth(v.y, v.m) ? v : null;
}

export function formatYmd({ y, m, d }: Ymd): string {
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
}

export function isLeap(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

export function daysInMonth(y: number, m: number): number {
  return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
}

export function daysInYear(y: number): number {
  return isLeap(y) ? 366 : 365;
}

/** Days since 1970-01-01. */
export function dayNumber({ y, m, d }: Ymd): number {
  const t = new Date(0);
  t.setUTCFullYear(y, m - 1, d); // Date.UTC would map years 0-99 to 1900-1999
  return Math.round(t.getTime() / DAY_MS);
}

export function fromDayNumber(n: number): Ymd {
  const t = new Date(n * DAY_MS);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
}

/** 0 = Sunday ... 6 = Saturday. */
export function weekday(date: Ymd): number {
  return weekdayFromDayNumber(dayNumber(date));
}

export function weekdayFromDayNumber(n: number): number {
  return (((n + 4) % 7) + 7) % 7; // 1970-01-01 was a Thursday
}

export const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/** Adds months, clamping the day to the month end (Jan 31 + 1 month = Feb 28/29). */
export function addMonths(date: Ymd, months: number): Ymd {
  const total = date.y * 12 + (date.m - 1) + months;
  const y = Math.floor(total / 12);
  const m = total - y * 12 + 1;
  return { y, m, d: Math.min(date.d, daysInMonth(y, m)) };
}

export function addDays(date: Ymd, days: number): Ymd {
  return fromDayNumber(dayNumber(date) + days);
}

/** Calendar difference a -> b in years, months and days (a <= b; swapped otherwise). */
export function diffYmd(a: Ymd, b: Ymd) {
  if (dayNumber(a) > dayNumber(b)) [a, b] = [b, a];
  let months = (b.y - a.y) * 12 + (b.m - a.m);
  if (addMonthsDay(a, months) > dayNumber(b)) months--;
  const days = dayNumber(b) - addMonthsDay(a, months);
  return { years: Math.floor(months / 12), months: months % 12, days, totalMonths: months };
}
const addMonthsDay = (a: Ymd, months: number) => dayNumber(addMonths(a, months));

export const WEEKENDS = {
  "sat-sun": [6, 0],
  "fri-sat": [5, 6],
  fri: [5],
  sun: [0],
  none: [] as number[],
} as const;
export type Weekend = keyof typeof WEEKENDS;

export type WorkingDaysOptions = {
  includeEnd?: boolean;
  halfDays?: readonly number[];
};

export type WorkingDaysResult = {
  work: number;
  fullWorkDays: number;
  halfWorkDays: number;
  weekendDays: number;
  holidayDays: number;
  calendarDays: number;
  swapped: boolean;
};

/**
 * Working days between start and end using O(1) whole-week arithmetic (handles multi-century ranges
 * instantaneously). A holiday falling on a weekend is not double-counted; half-day weekdays count
 * as 0.5 working day when not a weekend or holiday.
 */
export function workingDays(
  start: Ymd,
  end: Ymd,
  weekend: readonly number[],
  holidays: string[] = [],
  options: WorkingDaysOptions = {},
): WorkingDaysResult {
  const includeEnd = options.includeEnd ?? true;
  let a = dayNumber(start);
  let b = dayNumber(end);
  const swapped = a > b;
  if (swapped) [a, b] = [b, a];

  if (!includeEnd) {
    if (a === b) {
      return { work: 0, fullWorkDays: 0, halfWorkDays: 0, weekendDays: 0, holidayDays: 0, calendarDays: 0, swapped };
    }
    b -= 1;
  }

  const calendarDays = b - a + 1;
  const fullWeeks = Math.floor(calendarDays / 7);
  const rem = calendarDays % 7;
  const startWd = weekdayFromDayNumber(a);

  const weekendSet = new Set(weekend);
  const halfSet = new Set((options.halfDays ?? []).filter((d) => !weekendSet.has(d)));

  let weekendDays = 0;
  let halfWorkDays = 0;
  let fullWorkDays = 0;

  for (let wd = 0; wd < 7; wd++) {
    const offsetFromStart = (wd - startWd + 7) % 7;
    const occurrences = fullWeeks + (offsetFromStart < rem ? 1 : 0);
    if (weekendSet.has(wd)) weekendDays += occurrences;
    else if (halfSet.has(wd)) halfWorkDays += occurrences;
    else fullWorkDays += occurrences;
  }

  const uniqueHolidayNums = new Set<number>();
  for (const h of holidays) {
    const parsed = parseYmd(h);
    if (!parsed) continue;
    const n = dayNumber(parsed);
    if (n >= a && n <= b) uniqueHolidayNums.add(n);
  }

  let holidayDays = 0;
  let halfHolidays = 0;
  for (const hn of uniqueHolidayNums) {
    const wd = weekdayFromDayNumber(hn);
    if (weekendSet.has(wd)) continue; // holiday on weekend already excluded
    holidayDays++;
    if (halfSet.has(wd)) {
      halfWorkDays--;
      halfHolidays++;
    } else {
      fullWorkDays--;
    }
  }

  const work = fullWorkDays + halfWorkDays * 0.5;
  return {
    work,
    fullWorkDays,
    halfWorkDays,
    weekendDays,
    holidayDays: holidayDays - halfHolidays * 0.5,
    calendarDays,
    swapped,
  };
}

export type AddWorkingDaysResult = {
  date: Ymd;
  calendarDays: number;
  skippedWeekends: number;
  skippedHolidays: number;
};

/**
 * Add (positive) or subtract (negative) N working days from `start`, skipping weekends and holidays.
 * Returns null when every day of the week is marked as a weekend.
 */
export function addWorkingDays(
  start: Ymd,
  delta: number,
  weekend: readonly number[],
  holidays: string[] = [],
): AddWorkingDaysResult | null {
  const weekendSet = new Set(weekend);
  if (weekendSet.size >= 7) return null;
  const whole = Math.trunc(delta);
  if (whole === 0) return { date: start, calendarDays: 0, skippedWeekends: 0, skippedHolidays: 0 };

  const holidaySet = new Set(holidays.map(parseYmd).filter((h): h is Ymd => !!h).map(dayNumber));
  const step = whole > 0 ? 1 : -1;
  const target = Math.abs(whole);

  let cur = dayNumber(start);
  let counted = 0;
  let skippedWeekends = 0;
  let skippedHolidays = 0;

  while (counted < target) {
    cur += step;
    const wd = weekdayFromDayNumber(cur);
    if (weekendSet.has(wd)) {
      skippedWeekends++;
    } else if (holidaySet.has(cur)) {
      skippedHolidays++;
    } else {
      counted++;
    }
  }

  return {
    date: fromDayNumber(cur),
    calendarDays: Math.abs(cur - dayNumber(start)),
    skippedWeekends,
    skippedHolidays,
  };
}

/** Business minutes between two date-times within a daily [workStartMin, workEndMin] window. */
export function businessMinutesBetween(
  startDate: Ymd,
  startMin: number,
  endDate: Ymd,
  endMin: number,
  weekend: readonly number[],
  holidays: string[] = [],
  workStartMin = 9 * 60,
  workEndMin = 17 * 60,
): { minutes: number; swapped: boolean } {
  if (workEndMin <= workStartMin) return { minutes: 0, swapped: false };
  let aDay = dayNumber(startDate);
  let bDay = dayNumber(endDate);
  let aMin = startMin;
  let bMin = endMin;
  let swapped = false;
  if (aDay > bDay || (aDay === bDay && aMin > bMin)) {
    [aDay, bDay] = [bDay, aDay];
    [aMin, bMin] = [bMin, aMin];
    swapped = true;
  }

  const weekendSet = new Set(weekend);
  const holidaySet = new Set(holidays.map(parseYmd).filter((h): h is Ymd => !!h).map(dayNumber));
  const dailyWindow = workEndMin - workStartMin;

  if (aDay === bDay) {
    const wd = weekdayFromDayNumber(aDay);
    if (weekendSet.has(wd) || holidaySet.has(aDay)) return { minutes: 0, swapped };
    const from = Math.max(aMin, workStartMin);
    const to = Math.min(bMin, workEndMin);
    return { minutes: Math.max(0, to - from), swapped };
  }

  let total = 0;
  // First partial day
  const wdA = weekdayFromDayNumber(aDay);
  if (!weekendSet.has(wdA) && !holidaySet.has(aDay)) {
    total += Math.max(0, workEndMin - Math.max(aMin, workStartMin));
  }
  // Last partial day
  const wdB = weekdayFromDayNumber(bDay);
  if (!weekendSet.has(wdB) && !holidaySet.has(bDay)) {
    total += Math.max(0, Math.min(bMin, workEndMin) - workStartMin);
  }
  // Full days strictly between aDay and bDay
  if (bDay - aDay > 1) {
    const mid = workingDays(fromDayNumber(aDay + 1), fromDayNumber(bDay - 1), weekend, holidays, { includeEnd: true });
    total += mid.fullWorkDays * dailyWindow;
  }

  return { minutes: total, swapped };
}

// ---------- Exact age ----------

export type Feb29Rule = "feb28" | "mar1";

/** Age on a date, next birthday and days lived. Supports Feb 28 or Mar 1 non-leap rule for Feb 29 births. */
export function age(birth: Ymd, today: Ymd, feb29Rule: Feb29Rule = "feb28") {
  const lived = dayNumber(today) - dayNumber(birth);
  let { years, months, days } = diffYmd(birth, today);

  if (feb29Rule === "mar1" && birth.m === 2 && birth.d === 29 && !isLeap(today.y)) {
    if (today.m === 2 && today.d === 28) {
      // Under Mar 1 rule, they have not yet reached their birthday on Feb 28
      const prevYear = today.y - 1;
      years = prevYear - birth.y;
      months = 11;
      days = isLeap(prevYear) ? 30 : 27;
    } else if (today.m === 3 && today.d === 1) {
      years = today.y - birth.y;
      months = 0;
      days = 0;
    }
  }

  const birthdayIn = (y: number): Ymd => {
    if (birth.m === 2 && birth.d === 29 && !isLeap(y)) {
      return feb29Rule === "mar1" ? { y, m: 3, d: 1 } : { y, m: 2, d: 28 };
    }
    return { y, m: birth.m, d: Math.min(birth.d, daysInMonth(y, birth.m)) };
  };

  let next = birthdayIn(today.y);
  if (dayNumber(next) < dayNumber(today)) next = birthdayIn(today.y + 1);

  return {
    years,
    months,
    days,
    totalDays: lived,
    totalWeeks: Math.floor(lived / 7),
    totalMonths: years * 12 + months,
    nextBirthday: next,
    daysToBirthday: dayNumber(next) - dayNumber(today),
    nextAge: next.y - birth.y,
  };
}

export type AgeLimit = { years: number; months?: number; days?: number };

export function checkAgeEligibility(
  birth: Ymd,
  onDate: Ymd,
  minAge?: AgeLimit | null,
  maxAge?: AgeLimit | null,
  feb29Rule: Feb29Rule = "feb28",
) {
  const onNum = dayNumber(onDate);
  const current = age(birth, onDate, feb29Rule);

  const addLimit = (limit: AgeLimit): number => {
    const afterMonths = addMonths(birth, limit.years * 12 + (limit.months ?? 0));
    if (feb29Rule === "mar1" && birth.m === 2 && birth.d === 29 && !isLeap(afterMonths.y) && afterMonths.m === 2 && afterMonths.d === 28) {
      return dayNumber({ y: afterMonths.y, m: 3, d: 1 }) + (limit.days ?? 0);
    }
    return dayNumber(afterMonths) + (limit.days ?? 0);
  };

  if (minAge) {
    const minEligibleDay = addLimit(minAge);
    if (onNum < minEligibleDay) {
      return {
        eligible: false,
        status: "too-young" as const,
        marginDays: minEligibleDay - onNum,
        age: current,
      };
    }
  }

  if (maxAge) {
    const maxEligibleDay = addLimit(maxAge);
    if (onNum > maxEligibleDay) {
      return {
        eligible: false,
        status: "too-old" as const,
        marginDays: onNum - maxEligibleDay,
        age: current,
      };
    }
    const remainingDays = maxEligibleDay - onNum;
    return {
      eligible: true,
      status: "eligible" as const,
      marginDays: remainingDays,
      age: current,
    };
  }

  return {
    eligible: true,
    status: "eligible" as const,
    marginDays: 0,
    age: current,
  };
}

export function ageMilestones(birth: Ymd, today: Ymd) {
  const lived = dayNumber(today) - dayNumber(birth);
  const roundDays = [1000, 2500, 5000, 7500, 10000, 12500, 15000, 20000, 25000, 30000, 35000, 40000];
  const nextDays = roundDays.find((d) => d > lived) ?? Math.ceil((lived + 1) / 5000) * 5000;
  const nextDaysDate = addDays(birth, nextDays);

  // 1 billion / 2 billion seconds (~11,574.07 days per billion seconds)
  const billionDays = Math.ceil(1_000_000_000 / 86400);
  const twoBillionDays = Math.ceil(2_000_000_000 / 86400);
  const nextSecMilestone =
    lived < billionDays
      ? { label: "1 billion seconds", date: addDays(birth, billionDays), daysLeft: billionDays - lived }
      : lived < twoBillionDays
        ? { label: "2 billion seconds", date: addDays(birth, twoBillionDays), daysLeft: twoBillionDays - lived }
        : {
            label: "3 billion seconds",
            date: addDays(birth, Math.ceil(3_000_000_000 / 86400)),
            daysLeft: Math.ceil(3_000_000_000 / 86400) - lived,
          };

  const planets = [
    { name: "Mercury", periodDays: 87.969 },
    { name: "Venus", periodDays: 224.701 },
    { name: "Earth", periodDays: 365.256 },
    { name: "Mars", periodDays: 686.98 },
    { name: "Jupiter", periodDays: 4332.59 },
    { name: "Saturn", periodDays: 10759.22 },
  ].map((p) => ({ name: p.name, years: +(lived / p.periodDays).toFixed(2) }));

  return {
    nextDays,
    nextDaysDate,
    daysUntilNextDays: nextDays - lived,
    nextSecMilestone,
    heartbeatsApprox: Math.round(lived * 1440 * 72),
    breathsApprox: Math.round(lived * 1440 * 16),
    planets,
  };
}

/** Finds the date when the older person is exactly twice the younger person's age (in days). */
export function doubleAgeDate(birthA: Ymd, birthB: Ymd): Ymd | null {
  const a = dayNumber(birthA);
  const b = dayNumber(birthB);
  if (a === b) return null;
  const older = Math.min(a, b);
  const younger = Math.max(a, b);
  // (D - older) = 2 * (D - younger) => D = 2 * younger - older
  return fromDayNumber(2 * younger - older);
}

// ---------- Week numbers (ISO 8601, US, Middle East, Fiscal) ----------

export type WeekSystem = "iso" | "us" | "me" | "fiscal";
export type FiscalStart = { m: number; d: number };

export function dayOfYear(date: Ymd): number {
  return dayNumber(date) - dayNumber({ y: date.y, m: 1, d: 1 }) + 1;
}

export function daysRemainingInYear(date: Ymd): number {
  return daysInYear(date.y) - dayOfYear(date);
}

/** ISO week (weeks start Monday; week 1 holds the year's first Thursday). */
export function isoWeek(date: Ymd) {
  const n = dayNumber(date);
  const isoDay = weekday(date) || 7; // Mon=1..Sun=7
  const thursday = fromDayNumber(n + 4 - isoDay);
  const week = Math.floor((dayNumber(thursday) - dayNumber({ y: thursday.y, m: 1, d: 1 })) / 7) + 1;
  return { year: thursday.y, week, day: isoDay };
}

export function isoWeeksInYear(year: number): number {
  return isoWeek({ y: year, m: 12, d: 28 }).week; // Dec 28 is always in the last week
}

/** Monday..Sunday of an ISO week, or null if the week does not exist. */
export function isoWeekRange(year: number, week: number) {
  if (!Number.isInteger(week) || week < 1 || week > isoWeeksInYear(year)) return null;
  const jan4 = { y: year, m: 1, d: 4 }; // Jan 4 is always in week 1
  const monday = dayNumber(jan4) - ((weekday(jan4) || 7) - 1) + (week - 1) * 7;
  return { start: fromDayNumber(monday), end: fromDayNumber(monday + 6) };
}

function week1StartForCalendarSystem(year: number, startWeekday: number): number {
  const jan1 = { y: year, m: 1, d: 1 };
  const wd = weekday(jan1);
  const back = (wd - startWeekday + 7) % 7;
  return dayNumber(jan1) - back;
}

function fiscalYearStartDay(fiscalYear: number, fiscalStart: FiscalStart): number {
  const m = Math.max(1, Math.min(12, fiscalStart.m));
  const d = Math.max(1, Math.min(daysInMonth(fiscalYear, m), fiscalStart.d));
  return dayNumber({ y: fiscalYear, m, d });
}

export type WeekInfoResult = {
  year: number;
  week: number;
  day: number; // 1..7 inside week
  start: Ymd;
  end: Ymd;
  weeksInYear: number;
};

/**
 * Week info across ISO 8601 (Mon start), US (Sun start, week containing Jan 1),
 * Middle East (Sat start, week containing Jan 1), and Fiscal (7-day blocks from fiscalStart).
 */
export function weekInfo(
  date: Ymd,
  system: WeekSystem = "iso",
  fiscalStart: FiscalStart = { m: 7, d: 1 },
): WeekInfoResult {
  const n = dayNumber(date);

  if (system === "iso") {
    const w = isoWeek(date);
    const total = isoWeeksInYear(w.year);
    const r = isoWeekRange(w.year, w.week);
    return {
      year: w.year,
      week: w.week,
      day: w.day,
      start: r ? r.start : date,
      end: r ? r.end : date,
      weeksInYear: total,
    };
  }

  if (system === "us" || system === "me") {
    const startWd = system === "us" ? 0 : 6; // Sun=0, Sat=6
    const nextW1 = week1StartForCalendarSystem(date.y + 1, startWd);
    const curW1 = week1StartForCalendarSystem(date.y, startWd);
    const prevW1 = week1StartForCalendarSystem(date.y - 1, startWd);

    let wYear = date.y;
    let w1 = curW1;
    let nextStart = nextW1;
    if (n >= nextW1) {
      wYear = date.y + 1;
      w1 = nextW1;
      nextStart = week1StartForCalendarSystem(date.y + 2, startWd);
    } else if (n < curW1) {
      wYear = date.y - 1;
      w1 = prevW1;
      nextStart = curW1;
    }
    const diff = n - w1;
    const week = Math.floor(diff / 7) + 1;
    const day = (diff % 7) + 1;
    const weeksInYear = Math.round((nextStart - w1) / 7);
    const startNum = w1 + (week - 1) * 7;
    return {
      year: wYear,
      week,
      day,
      start: fromDayNumber(startNum),
      end: fromDayNumber(startNum + 6),
      weeksInYear,
    };
  }

  // Fiscal week: FY year Y starts on fiscalStart in year Y (e.g. Jul 1 2026 -> FY 2026)
  const fyCandidate = fiscalYearStartDay(date.y, fiscalStart);
  const fy = n >= fyCandidate ? date.y : date.y - 1;
  const fyStart = fiscalYearStartDay(fy, fiscalStart);
  const fyNext = fiscalYearStartDay(fy + 1, fiscalStart);
  const diff = n - fyStart;
  const week = Math.floor(diff / 7) + 1;
  const day = (diff % 7) + 1;
  const totalDays = fyNext - fyStart;
  const weeksInYear = Math.ceil(totalDays / 7);
  const startNum = fyStart + (week - 1) * 7;
  const endNum = Math.min(startNum + 6, fyNext - 1);
  return {
    year: fy,
    week,
    day,
    start: fromDayNumber(startNum),
    end: fromDayNumber(endNum),
    weeksInYear,
  };
}

export function weeksInYearForSystem(
  year: number,
  system: WeekSystem = "iso",
  fiscalStart: FiscalStart = { m: 7, d: 1 },
): number {
  if (system === "iso") return isoWeeksInYear(year);
  if (system === "us" || system === "me") {
    const startWd = system === "us" ? 0 : 6;
    return Math.round(
      (week1StartForCalendarSystem(year + 1, startWd) - week1StartForCalendarSystem(year, startWd)) / 7,
    );
  }
  const fyStart = fiscalYearStartDay(year, fiscalStart);
  const fyNext = fiscalYearStartDay(year + 1, fiscalStart);
  return Math.ceil((fyNext - fyStart) / 7);
}

export function weekRangeForSystem(
  year: number,
  week: number,
  system: WeekSystem = "iso",
  fiscalStart: FiscalStart = { m: 7, d: 1 },
): { start: Ymd; end: Ymd } | null {
  const max = weeksInYearForSystem(year, system, fiscalStart);
  if (!Number.isInteger(week) || week < 1 || week > max) return null;
  if (system === "iso") return isoWeekRange(year, week);
  if (system === "us" || system === "me") {
    const startWd = system === "us" ? 0 : 6;
    const w1 = week1StartForCalendarSystem(year, startWd);
    const startNum = w1 + (week - 1) * 7;
    return { start: fromDayNumber(startNum), end: fromDayNumber(startNum + 6) };
  }
  const fyStart = fiscalYearStartDay(year, fiscalStart);
  const fyNext = fiscalYearStartDay(year + 1, fiscalStart);
  const startNum = fyStart + (week - 1) * 7;
  const endNum = Math.min(startNum + 6, fyNext - 1);
  return { start: fromDayNumber(startNum), end: fromDayNumber(endNum) };
}

export function yearWeekTable(
  year: number,
  system: WeekSystem = "iso",
  fiscalStart: FiscalStart = { m: 7, d: 1 },
) {
  const count = weeksInYearForSystem(year, system, fiscalStart);
  const rows: { week: number; start: Ymd; end: Ymd }[] = [];
  for (let w = 1; w <= count; w++) {
    const r = weekRangeForSystem(year, w, system, fiscalStart);
    if (r) rows.push({ week: w, ...r });
  }
  return rows;
}

// ---------- Add / subtract time & durations ----------

export type Amount = {
  years?: number;
  months?: number;
  weeks?: number;
  days?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
};

/**
 * Adds to a local date-time. Years/months clamp to month end; weeks/days move the calendar date
 * (wall-clock time kept across DST); hours/minutes/seconds add real elapsed time.
 */
export function addToDateTime(start: Date, a: Amount): Date {
  const ymd = addMonths(
    { y: start.getFullYear(), m: start.getMonth() + 1, d: start.getDate() },
    (a.years ?? 0) * 12 + (a.months ?? 0),
  );
  const moved = addDays(ymd, (a.weeks ?? 0) * 7 + (a.days ?? 0));
  const out = new Date(start);
  out.setFullYear(moved.y, moved.m - 1, moved.d);
  const elapsedMs = ((a.hours ?? 0) * 3600 + (a.minutes ?? 0) * 60 + (a.seconds ?? 0)) * 1000;
  return new Date(out.getTime() + elapsedMs);
}

/** Local Date -> "YYYY-MM-DDTHH:mm" (value for <input type="datetime-local">). */
export function toLocalInput(d: Date): string {
  return `${formatYmd({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() })}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Local Date -> "YYYY-MM-DD HH:mm:ss". */
export function formatLocalDateTime(d: Date): string {
  return `${formatYmd({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() })} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Today as Ymd in the local time zone. */
export function todayYmd(now = new Date()): Ymd {
  return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
}

/** Formats an Amount as ISO 8601 duration string (e.g. P1Y2M3DT4H5M6S). */
export function formatIsoDuration(a: Amount): string {
  const y = Math.abs(Math.trunc(a.years ?? 0));
  const mo = Math.abs(Math.trunc(a.months ?? 0));
  const d = Math.abs(Math.trunc((a.weeks ?? 0) * 7 + (a.days ?? 0)));
  const h = Math.abs(Math.trunc(a.hours ?? 0));
  const min = Math.abs(Math.trunc(a.minutes ?? 0));
  const s = Math.abs(Math.trunc(a.seconds ?? 0));

  const datePart = `${y ? `${y}Y` : ""}${mo ? `${mo}M` : ""}${d ? `${d}D` : ""}`;
  const timePart = `${h ? `${h}H` : ""}${min ? `${min}M` : ""}${s ? `${s}S` : ""}`;
  if (!datePart && !timePart) return "PT0S";
  return `P${datePart}${timePart ? `T${timePart}` : ""}`;
}

export function formatSecondsAsHms(totalSeconds: number): string {
  const sign = totalSeconds < 0 ? "-" : "";
  const abs = Math.abs(Math.round(totalSeconds));
  const h = Math.floor(abs / 3600);
  const m = Math.floor((abs % 3600) / 60);
  const s = abs % 60;
  return `${sign}${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** Parses one duration token like "1:30", "1:30:45", "-0:45", "1h 30m 10s", "2.5h", "45m". Returns signed seconds or null. */
export function parseDurationToken(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  let sign = 1;
  let body = trimmed;
  if (body.startsWith("-")) {
    sign = -1;
    body = body.slice(1).trim();
  } else if (body.startsWith("+")) {
    body = body.slice(1).trim();
  }
  if (!body) return null;

  // Colon format: HH:MM or HH:MM:SS
  const colon = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(body);
  if (colon) {
    const h = Number(colon[1]);
    const m = Number(colon[2]);
    const s = colon[3] !== undefined ? Number(colon[3]) : 0;
    if (m >= 60 || s >= 60) return null;
    return sign * (h * 3600 + m * 60 + s);
  }

  // Unit format: e.g. "1h 30m 15s", "2.5h", "90m", "45s"
  const unitRegex = /(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes|s|sec|secs|second|seconds)\b/gi;
  let matched = false;
  let total = 0;
  let leftover = body;
  for (const match of body.matchAll(unitRegex)) {
    matched = true;
    const val = Number(match[1]);
    const unit = match[2].toLowerCase()[0];
    if (unit === "h") total += val * 3600;
    else if (unit === "m") total += val * 60;
    else total += val;
    leftover = leftover.replace(match[0], "");
  }
  if (matched && leftover.trim() === "") {
    return sign * Math.round(total);
  }

  return null;
}

export function sumDurations(input: string) {
  // Normalize inline " + " or " - " expressions into line-by-line tokens
  const normalized = input
    .replace(/\r/g, "")
    .replace(/\s*\+\s*/g, "\n+")
    .replace(/\s+-\s*/g, "\n-")
    .replace(/[,;]/g, "\n");
  const lines = normalized
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const items: { token: string; seconds: number }[] = [];
  const invalidTokens: string[] = [];
  let totalSeconds = 0;

  for (const line of lines) {
    const secs = parseDurationToken(line);
    if (secs === null) {
      invalidTokens.push(line);
    } else {
      items.push({ token: line, seconds: secs });
      totalSeconds += secs;
    }
  }

  const abs = Math.abs(totalSeconds);
  const h = Math.floor(abs / 3600);
  const m = Math.floor((abs % 3600) / 60);
  const s = abs % 60;
  const iso = `${totalSeconds < 0 ? "-" : ""}${formatIsoDuration({ hours: h, minutes: m, seconds: s })}`;

  return {
    items,
    invalidTokens,
    totalSeconds,
    formattedHms: formatSecondsAsHms(totalSeconds),
    decimalHours: Number((totalSeconds / 3600).toFixed(4)),
    isoDuration: iso,
  };
}

/** Parses "HH:MM" or "HH:MM:SS" into seconds since midnight. */
export function parseClockSeconds(clock: string): number | null {
  const m = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(clock.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  const s = m[3] ? Number(m[3]) : 0;
  if (h > 23 || min > 59 || s > 59) return null;
  return h * 3600 + min * 60 + s;
}

export function shiftDuration(startClock: string, endClock: string, breakMinutes = 0) {
  const s1 = parseClockSeconds(startClock);
  const s2 = parseClockSeconds(endClock);
  if (s1 === null || s2 === null) return null;
  const overnight = s2 < s1;
  const grossSeconds = overnight ? s2 + 86400 - s1 : s2 - s1;
  const breakSeconds = Math.max(0, Math.round(breakMinutes * 60));
  const netSeconds = grossSeconds - breakSeconds;
  return {
    overnight,
    grossSeconds,
    breakSeconds,
    netSeconds,
    formattedGross: formatSecondsAsHms(grossSeconds),
    formattedNet: formatSecondsAsHms(netSeconds),
    decimalHours: Number((netSeconds / 3600).toFixed(4)),
  };
}
