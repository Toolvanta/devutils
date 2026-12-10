import { test } from "node:test";
import assert from "node:assert/strict";
import {
  WEEKENDS,
  addMonths,
  addToDateTime,
  addWorkingDays,
  age,
  ageMilestones,
  businessMinutesBetween,
  checkAgeEligibility,
  dayNumber,
  dayOfYear,
  daysRemainingInYear,
  diffYmd,
  doubleAgeDate,
  formatIsoDuration,
  formatSecondsAsHms,
  formatYmd,
  fromDayNumber,
  isoWeek,
  isoWeekRange,
  isoWeeksInYear,
  parseDurationToken,
  parseYmd,
  shiftDuration,
  sumDurations,
  weekInfo,
  weekRangeForSystem,
  weekday,
  weeksInYearForSystem,
  workingDays,
  yearWeekTable,
  type Ymd,
} from "./dates.ts";
import { searchZones } from "./cities.ts";
import { getHolidayPreset, gregorianEaster, pakistanHolidays, ukHolidays, usHolidays } from "./holidays.ts";
import {
  allZones,
  bestOverlapSlots,
  buildGoogleCalendarUrl,
  buildIcsEvent,
  canonicalizeZone,
  defaultWeekendForZone,
  dstStatus,
  foldIcsLine,
  formatOffset,
  meetingGrid,
  meetingGridExtended,
  offsetMinutes,
  wallTime,
  zonedToUtc,
  zonedToUtcDetailed,
} from "./zones.ts";
import {
  fromHijri,
  fromHijriDetailed,
  hijriAge,
  hijriMonthGrid,
  islamicEventsForYear,
  toHijri,
  toHijriDetailed,
} from "./hijri.ts";

const d = (s: string): Ymd => {
  const parsed = parseYmd(s);
  if (!parsed) throw new Error(`Invalid test date: ${s}`);
  return parsed;
};
const fmt = (x: Ymd | null) => (x ? formatYmd(x) : null);

test("parse and format", () => {
  assert.equal(parseYmd("2023-02-29"), null);
  assert.equal(fmt(parseYmd("2024-02-29")), "2024-02-29");
  assert.equal(parseYmd("2024-13-01"), null);
  assert.equal(weekday(d("2026-11-29")), 0); // Sunday
  assert.equal(dayNumber(d("1970-01-01")), 0);
  assert.equal(fmt(d("0050-06-01")), "0050-06-01");
  assert.equal(dayNumber(d("0050-06-01")) < dayNumber(d("1950-06-01")), true);
});

test("month-end clamping", () => {
  assert.equal(fmt(addMonths(d("2023-01-31"), 1)), "2023-02-28");
  assert.equal(fmt(addMonths(d("2024-01-31"), 1)), "2024-02-29");
  assert.equal(fmt(addMonths(d("2024-03-31"), -1)), "2024-02-29");
  assert.equal(fmt(addMonths(d("2024-02-29"), 12)), "2025-02-28");
  assert.equal(fmt(addMonths(d("2024-12-15"), 1)), "2025-01-15");
});

test("date difference", () => {
  assert.deepEqual(diffYmd(d("2020-01-15"), d("2024-03-20")), { years: 4, months: 2, days: 5, totalMonths: 50 });
  assert.deepEqual(diffYmd(d("2024-01-31"), d("2024-03-01")), { years: 0, months: 1, days: 1, totalMonths: 1 });
  assert.deepEqual(diffYmd(d("2024-03-20"), d("2020-01-15")).years, 4); // swapped
  assert.equal(dayNumber(d("2024-12-31")) - dayNumber(d("2024-01-01")), 365);
});

test("working days: arithmetic parity, half-days, inclusive toggle & huge ranges", () => {
  assert.equal(workingDays(d("2026-11-02"), d("2026-11-15"), WEEKENDS["sat-sun"]).work, 10);
  assert.equal(workingDays(d("2026-11-02"), d("2026-11-15"), WEEKENDS["fri-sat"]).work, 10);
  assert.equal(workingDays(d("2026-11-02"), d("2026-11-15"), WEEKENDS.sun).work, 12);
  const r = workingDays(d("2026-11-02"), d("2026-11-15"), WEEKENDS["sat-sun"], ["2026-11-09", "2026-11-14", "bad"]);
  assert.equal(r.work, 9);
  assert.equal(r.weekendDays, 4);
  assert.equal(r.holidayDays, 1);
  assert.equal(r.calendarDays, 14);
  assert.equal(r.swapped, false);

  // Exclude end date
  const excl = workingDays(d("2026-11-02"), d("2026-11-06"), WEEKENDS["sat-sun"], [], { includeEnd: false });
  assert.equal(excl.work, 4); // Mon-Thu
  assert.equal(workingDays(d("2026-11-02"), d("2026-11-02"), WEEKENDS["sat-sun"], [], { includeEnd: false }).work, 0);

  // Half-day Saturday (only Sun weekend, Sat half-day = 0.5)
  const half = workingDays(d("2026-11-02"), d("2026-11-08"), WEEKENDS.sun, [], { halfDays: [6] });
  assert.equal(half.work, 5.5);

  // Swapped start/end flag
  const swapped = workingDays(d("2026-11-15"), d("2026-11-02"), WEEKENDS["sat-sun"]);
  assert.equal(swapped.swapped, true);
  assert.equal(swapped.work, 10);

  // Multi-century O(1) test (> 100 years)
  const century = workingDays(d("1900-01-01"), d("2100-12-31"), WEEKENDS["sat-sun"]);
  assert.equal(century.calendarDays, 73414);
  assert.ok(century.work > 52000);
});

test("addWorkingDays forward/backward & businessMinutesBetween", () => {
  // Fri 2026-11-06 + 1 working day (sat-sun weekend) -> Mon 2026-11-09
  const fwd = addWorkingDays(d("2026-11-06"), 1, WEEKENDS["sat-sun"]);
  assert.equal(fmt(fwd?.date ?? null), "2026-11-09");
  assert.equal(fwd?.skippedWeekends, 2);

  // Skip holiday on Mon 2026-11-09 -> Tue 2026-11-10
  const fwdHol = addWorkingDays(d("2026-11-06"), 1, WEEKENDS["sat-sun"], ["2026-11-09"]);
  assert.equal(fmt(fwdHol?.date ?? null), "2026-11-10");
  assert.equal(fwdHol?.skippedHolidays, 1);

  // Backward: Mon 2026-11-09 - 1 working day -> Fri 2026-11-06
  const bwd = addWorkingDays(d("2026-11-09"), -1, WEEKENDS["sat-sun"]);
  assert.equal(fmt(bwd?.date ?? null), "2026-11-06");

  // All 7 days weekend -> null
  assert.equal(addWorkingDays(d("2026-11-09"), 1, [0, 1, 2, 3, 4, 5, 6]), null);

  // Business minutes: Mon 10:00 to Tue 12:00 with 09:00-17:00 window = 7h + 3h = 10h = 600m
  const bm = businessMinutesBetween(d("2026-11-02"), 10 * 60, d("2026-11-03"), 12 * 60, WEEKENDS["sat-sun"]);
  assert.equal(bm.minutes, 600);
});

test("holiday presets (Pakistan, UK, US)", () => {
  assert.equal(fmt(gregorianEaster(2026)), "2026-04-05");
  const pk = pakistanHolidays(2026);
  assert.ok(pk.some((h) => h.date === "2026-08-14"));
  assert.ok(pk.some((h) => h.estimated));
  const uk = ukHolidays(2026);
  assert.ok(uk.some((h) => h.date === "2026-04-03" && h.name === "Good Friday"));
  const us = usHolidays(2026);
  assert.ok(us.some((h) => h.date === "2026-07-03" && h.name === "Independence Day")); // Jul 4 2026 is Sat -> observed Fri
  const multi = getHolidayPreset("pk", [2026, 2027]);
  assert.ok(multi.length > pk.length);
});

test("exact age, Feb 29 rules, eligibility, milestones & double age", () => {
  const a = age(d("1990-05-20"), d("2026-11-29"));
  assert.equal(a.years, 36);
  assert.equal(a.months, 6);
  assert.equal(a.days, 9);
  assert.equal(fmt(a.nextBirthday), "2027-05-20");
  assert.equal(a.nextAge, 37);

  // Feb 29 -> Feb 28 rule vs Mar 1 rule
  const leapFeb28 = age(d("2000-02-29"), d("2027-01-01"), "feb28");
  assert.equal(fmt(leapFeb28.nextBirthday), "2027-02-28");
  const leapMar1 = age(d("2000-02-29"), d("2027-01-01"), "mar1");
  assert.equal(fmt(leapMar1.nextBirthday), "2027-03-01");
  assert.equal(age(d("2000-02-29"), d("2027-02-28"), "mar1").years, 26);
  assert.equal(age(d("2000-02-29"), d("2027-03-01"), "mar1").years, 27);
  assert.equal(age(d("2000-11-29"), d("2026-11-29")).daysToBirthday, 0);

  // Eligibility window (e.g. 21 to 30 years)
  const okElig = checkAgeEligibility(d("2000-01-01"), d("2026-01-01"), { years: 21 }, { years: 30 });
  assert.equal(okElig.eligible, true);
  const tooOld = checkAgeEligibility(d("1990-01-01"), d("2026-01-15"), { years: 21 }, { years: 30 });
  assert.equal(tooOld.status, "too-old");
  assert.ok(tooOld.marginDays > 2000);
  const tooYoung = checkAgeEligibility(d("2010-01-01"), d("2026-01-01"), { years: 21 }, { years: 30 });
  assert.equal(tooYoung.status, "too-young");

  const miles = ageMilestones(d("2000-01-01"), d("2026-01-01"));
  assert.equal(miles.nextDays, 10000);
  assert.equal(fmt(doubleAgeDate(d("1990-01-01"), d("2000-01-01"))), "2009-12-31");
});

test("week numbers: ISO, US, Middle East, Fiscal & day-of-year", () => {
  assert.deepEqual(isoWeek(d("2021-01-03")), { year: 2020, week: 53, day: 7 });
  assert.deepEqual(isoWeek(d("2021-01-04")), { year: 2021, week: 1, day: 1 });
  assert.deepEqual(isoWeek(d("2026-12-31")), { year: 2026, week: 53, day: 4 });
  assert.deepEqual(isoWeek(d("2019-12-30")), { year: 2020, week: 1, day: 1 });
  assert.equal(isoWeeksInYear(2020), 53);
  assert.equal(isoWeeksInYear(2025), 52);
  const r = isoWeekRange(2020, 53);
  assert.ok(r);
  assert.equal(fmt(r.start), "2020-12-28");
  assert.equal(fmt(r.end), "2021-01-03");
  const r26 = isoWeekRange(2026, 1);
  assert.ok(r26);
  assert.equal(fmt(r26.start), "2025-12-29");
  assert.equal(isoWeekRange(2025, 53), null);

  // US (Sunday start) & Middle East (Saturday start)
  const usJan1 = weekInfo(d("2026-01-01"), "us"); // Thu Jan 1 2026 -> Sun Dec 28..Sat Jan 3
  assert.equal(usJan1.week, 1);
  assert.equal(fmt(usJan1.start), "2025-12-28");
  assert.equal(fmt(usJan1.end), "2026-01-03");

  const meJan1 = weekInfo(d("2026-01-01"), "me"); // Thu Jan 1 2026 -> Sat Dec 27..Fri Jan 2
  assert.equal(meJan1.week, 1);
  assert.equal(fmt(meJan1.start), "2025-12-27");
  assert.equal(fmt(meJan1.end), "2026-01-02");

  // Pakistan Fiscal year (July 1)
  const fyStart = weekInfo(d("2026-07-01"), "fiscal", { m: 7, d: 1 });
  assert.equal(fyStart.year, 2026);
  assert.equal(fyStart.week, 1);
  const fyBefore = weekInfo(d("2026-06-30"), "fiscal", { m: 7, d: 1 });
  assert.equal(fyBefore.year, 2025);
  assert.equal(fyBefore.week, 53);

  assert.equal(yearWeekTable(2026, "iso").length, 53);
  assert.equal(weeksInYearForSystem(2026, "fiscal", { m: 7, d: 1 }), 53);
  assert.ok(weekRangeForSystem(2026, 1, "us"));
  assert.equal(dayOfYear(d("2024-12-31")), 366);
  assert.equal(daysRemainingInYear(d("2024-12-31")), 0);
});

test("add / subtract time, durations & shifts", () => {
  const out = addToDateTime(new Date(2024, 0, 31, 10, 30), { months: 1 });
  assert.equal(out.getMonth(), 1);
  assert.equal(out.getDate(), 29);
  assert.equal(out.getHours(), 10);
  const back = addToDateTime(new Date(2024, 2, 1, 0, 15), { minutes: -30 });
  assert.equal(back.getDate(), 29);
  assert.equal(back.getHours(), 23);
  assert.equal(back.getMinutes(), 45);
  const w = addToDateTime(new Date(2024, 0, 1), { weeks: 2, days: -1, years: 1, seconds: 45 });
  assert.equal(formatYmd({ y: w.getFullYear(), m: w.getMonth() + 1, d: w.getDate() }), "2025-01-14");
  assert.equal(w.getSeconds(), 45);

  assert.equal(formatIsoDuration({ years: 1, months: 2, days: 3, hours: 4, minutes: 5, seconds: 6 }), "P1Y2M3DT4H5M6S");
  assert.equal(formatIsoDuration({}), "PT0S");

  assert.equal(parseDurationToken("1:30"), 5400);
  assert.equal(parseDurationToken("1h 30m 15s"), 5415);
  assert.equal(parseDurationToken("-0:45"), -2700);
  const sum = sumDurations("1:30 + 2:45 + 0:50");
  assert.equal(sum.formattedHms, "05:05:00");
  assert.equal(sum.decimalHours, 5.0833);
  assert.equal(formatSecondsAsHms(-3661), "-01:01:01");

  // Overnight shift 22:00 -> 06:30 with 30m break = 8h net
  const shift = shiftDuration("22:00", "06:30", 30);
  assert.ok(shift);
  assert.equal(shift.overnight, true);
  assert.equal(shift.formattedNet, "08:00:00");
  assert.equal(shift.decimalHours, 8);
});

test("time zones across DST, canonicalisation, city search, overlap & .ics", () => {
  assert.equal(offsetMinutes(Date.UTC(2026, 0, 1), "Asia/Karachi"), 300);
  assert.equal(offsetMinutes(Date.UTC(2026, 0, 15), "America/New_York"), -300);
  assert.equal(offsetMinutes(Date.UTC(2026, 6, 15), "America/New_York"), -240);
  assert.equal(offsetMinutes(Date.UTC(2026, 0, 15), "Asia/Kolkata"), 330);
  assert.equal(offsetMinutes(Date.UTC(2026, 0, 15), "Asia/Kathmandu"), 345);
  assert.equal(offsetMinutes(Date.UTC(2026, 0, 15), "Pacific/Chatham"), 825); // +13:45 NZDST
  assert.equal(formatOffset(-210), "UTC-03:30");

  // Canonicalisation & fallback zone list
  const zones = allZones();
  assert.ok(zones.includes("UTC"));
  assert.equal(canonicalizeZone("Asia/Calcutta", zones), "Asia/Kolkata");
  assert.equal(canonicalizeZone("Europe/Kiev", zones), "Europe/Kyiv");
  assert.equal(canonicalizeZone("Asia/Katmandu", zones), "Asia/Kathmandu");

  // City alias search
  assert.equal(searchZones("Lahore", zones)[0]?.zone, "Asia/Karachi");
  assert.equal(searchZones("Islamabad", zones)[0]?.zone, "Asia/Karachi");
  assert.equal(searchZones("Mumbai", zones)[0]?.zone, "Asia/Kolkata");
  assert.equal(searchZones("NYC", zones)[0]?.zone, "America/New_York");
  assert.ok(searchZones("PST", zones).some((m) => m.zone === "Asia/Karachi"));
  assert.ok(searchZones("PST", zones).some((m) => m.zone === "America/Los_Angeles"));
  assert.equal(searchZones("GMT+5", zones)[0]?.zone, "Asia/Karachi");

  // 09:00 in New York in summer = 13:00 UTC = 18:00 Karachi
  const t = zonedToUtc(2026, 7, 1, 9, 0, "America/New_York");
  assert.equal(t, Date.UTC(2026, 6, 1, 13, 0));
  assert.deepEqual(wallTime(t, "Asia/Karachi"), { y: 2026, m: 7, d: 1, h: 18, min: 0 });
  assert.equal(zonedToUtc(2026, 1, 15, 9, 0, "America/New_York"), Date.UTC(2026, 0, 15, 14, 0));

  // Explicit gap & overlap reporting
  const gap = zonedToUtcDetailed(2026, 3, 8, 2, 30, "America/New_York");
  assert.equal(gap.status, "gap");
  assert.equal(gap.resolvedWall.h, 3);
  const overlap = zonedToUtcDetailed(2026, 11, 1, 1, 30, "America/New_York");
  assert.equal(overlap.status, "overlap");
  assert.equal(overlap.utc, Date.UTC(2026, 10, 1, 5, 30));
  assert.equal(overlap.altUtc, Date.UTC(2026, 10, 1, 6, 30));

  // DST status
  assert.equal(dstStatus(Date.UTC(2026, 6, 15), "America/New_York").isDst, true);
  assert.equal(dstStatus(Date.UTC(2026, 0, 15), "Asia/Karachi").observesDst, false);
  assert.ok(dstStatus(Date.UTC(2026, 0, 15), "Europe/London").nextTransition);

  // Extended grid & weekend awareness (Dubai Fri/Sat weekend)
  assert.deepEqual(defaultWeekendForZone("Asia/Dubai"), [5, 6]);
  const grid = meetingGrid(d("2026-07-01"), "Asia/Karachi", ["Asia/Karachi", "Europe/London", "America/New_York"]);
  assert.equal(grid.length, 24);
  assert.equal(grid[18].cells[2].hour, 9);
  assert.equal(grid[0].cells[2].dayShift, -1);
  assert.ok(!grid.some((r) => r.allWork));

  const ext = meetingGridExtended(d("2026-07-01"), "Asia/Karachi", [
    { id: "1", zone: "Asia/Karachi", workStart: 9, workEnd: 17 },
    { id: "2", zone: "Europe/London", workStart: 9, workEnd: 17 },
  ]);
  const top = bestOverlapSlots(ext, 4);
  assert.ok(top.every((s) => s.allWork));

  // .ics RFC 5545 folding & UTC timestamps
  const longLine = `DESCRIPTION:${"A".repeat(120)}`;
  const folded = foldIcsLine(longLine);
  assert.ok(folded.includes("\r\n "));
  for (const part of folded.split("\r\n")) {
    assert.ok(new TextEncoder().encode(part).length <= 75);
  }
  const ics = buildIcsEvent({
    title: "Team Sync, Global; Q4",
    startUtcMs: Date.UTC(2026, 6, 1, 13, 0),
    durationMinutes: 60,
    description: "Agenda line 1\nAgenda line 2",
    nowMs: Date.UTC(2026, 6, 1, 12, 0),
  });
  assert.ok(ics.includes("DTSTART:20260701T130000Z\r\n"));
  assert.ok(ics.includes("DTEND:20260701T140000Z\r\n"));
  assert.ok(ics.includes("SUMMARY:Team Sync\\, Global\\; Q4\r\n"));
  assert.ok(buildGoogleCalendarUrl({ title: "Sync", startUtcMs: Date.UTC(2026, 6, 1, 13, 0) }).includes("20260701T130000Z"));
});

test("Hijri <-> Gregorian (Umm al-Qura, civil, offset, range guard, events, age)", () => {
  assert.deepEqual(toHijri(d("2024-07-07")), { y: 1446, m: 1, d: 1 });
  assert.deepEqual(toHijri(d("2025-03-01")), { y: 1446, m: 9, d: 1 }); // 1 Ramadan 1446
  assert.equal(fmt(fromHijri({ y: 1446, m: 9, d: 1 })), "2025-03-01");
  assert.equal(fmt(fromHijri({ y: 1446, m: 1, d: 1 })), "2024-07-07");
  for (const s of ["1950-01-01", "2000-02-29", "2026-11-29", "2077-12-31"]) {
    assert.equal(fmt(fromHijri(toHijri(d(s)))), s);
  }
  // A 30th that does not exist in a 29-day month
  let n = dayNumber(d("2024-07-07"));
  while (!(toHijri(fromDayNumber(n)).d === 29 && toHijri(fromDayNumber(n + 1)).d === 1)) n++;
  const short = toHijri(fromDayNumber(n));
  assert.equal(fromHijri({ ...short, d: 30 }), null);

  // Moon-sighting offset (-1 day: local 1 Ramadan falls on 2025-03-02)
  const localRamadan = fromHijriDetailed({ y: 1446, m: 9, d: 1 }, { adjustDays: -1 });
  assert.equal(fmt(localRamadan?.date ?? null), "2025-03-02");
  const backLocal = toHijriDetailed(d("2025-03-02"), { adjustDays: -1 });
  assert.deepEqual(backLocal.hijri, { y: 1446, m: 9, d: 1 });

  // Range guard (< 1300 AH switches to islamic-civil)
  const old = toHijriDetailed(d("1800-01-01"), { calendar: "islamic-umalqura" });
  assert.equal(old.calendarUsed, "islamic-civil");
  assert.ok(old.fallbackReason);

  // Month grid & events & Hijri age
  const ramadanGrid = hijriMonthGrid(1446, 9);
  assert.ok(ramadanGrid.length === 29 || ramadanGrid.length === 30);
  const events = islamicEventsForYear(1446);
  assert.equal(events.length, 10);
  const hAge = hijriAge(d("2000-01-01"), d("2026-01-01"));
  assert.ok(hAge && hAge.years >= 26);
});
