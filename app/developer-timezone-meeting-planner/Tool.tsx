"use client";

import { useEffect, useMemo, useState } from "react";
import { downloadText, loadOnce } from "#shared/core";
import {
  CopyButton,
  DataTable,
  EmptyState,
  Field,
  ShareLinkButton,
  Slider,
  Toggle,
  useLocalState,
  useUrlState,
} from "#shared/ui";
type SearchZonesFn = typeof import("../../lib/datetools/cities").searchZones;
import { WEEKDAY_SHORT, dayNumber, formatYmd, parseYmd, weekday } from "../../lib/datetools/dates";
import {
  bestOverlapSlots,
  buildGoogleCalendarUrl,
  buildIcsEvent,
  canonicalizeZone,
  defaultWeekendForZone,
  dstStatus,
  formatOffset,
  meetingGridExtended,
  offsetMinutes,
  wallTime,
  zoneAbbreviation,
  zonedToUtcDetailed,
  type Participant,
} from "../../lib/datetools/zones";
import { useClientTodayYmd, useIsClient, useNowMs } from "../_components/datetools/client-hooks";
import { useClientZones } from "../_components/datetools/zone-hooks";

const DEFAULT_PARTICIPANTS: Participant[] = [
  { id: "p-khi", zone: "Asia/Karachi", label: "Karachi", workStart: 9, workEnd: 17, weekendDays: [6, 0] },
  { id: "p-dxb", zone: "Asia/Dubai", label: "Dubai", workStart: 9, workEnd: 17, weekendDays: [5, 6] },
  { id: "p-lon", zone: "Europe/London", label: "London", workStart: 9, workEnd: 17, weekendDays: [6, 0] },
  { id: "p-nyc", zone: "America/New_York", label: "New York", workStart: 9, workEnd: 17, weekendDays: [6, 0] },
];

const pad = (n: number) => String(n).padStart(2, "0");

function formatClock(h: number, m: number, use12h: boolean): string {
  if (!use12h) return `${pad(h)}:${pad(m)}`;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)} ${period}`;
}

function formatClockWithSec(h: number, m: number, s: number, use12h: boolean): string {
  if (!use12h) return `${pad(h)}:${pad(m)}:${pad(s)}`;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)}:${pad(s)} ${period}`;
}

function shiftLabel(n: number): string {
  if (!n) return "";
  return ` (${n > 0 ? "+" : ""}${n}d)`;
}

function parseMinutesFromTime(t: string): number {
  const m = /^(\d{2}):(\d{2})$/.exec(t);
  if (!m) return 9 * 60;
  return Number(m[1]) * 60 + Number(m[2]);
}

function minutesToTimeStr(total: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, total));
  return `${pad(Math.floor(clamped / 60))}:${pad(clamped % 60)}`;
}

export function Tool() {
  const mounted = useIsClient();
  const nowMs = useNowMs();
  const clientToday = useClientTodayYmd("2026-12-02");
  const { zones, localZone } = useClientZones();

  const [savedParticipants, setSavedParticipants] = useLocalState<Participant[]>(
    "dt-tz-participants-v2",
    DEFAULT_PARTICIPANTS,
  );
  const [use12h, setUse12h] = useLocalState<boolean>("dt-tz-use12h", false);
  const [showLive, setShowLive] = useLocalState<boolean>("dt-tz-live", true);

  const [urlState, setUrlState] = useUrlState({
    d: "",
    t: "",
    from: "",
    z: "",
    title: "",
    dur: "",
  });

  const [query, setQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const activeDate = urlState.d || clientToday;
  const activeTime = urlState.t || "09:00";
  const activeFrom = mounted
    ? canonicalizeZone(urlState.from || localZone, zones)
    : urlState.from || "UTC";
  const meetingTitle = urlState.title || "Team Meeting";
  const durationMinutes = Number(urlState.dur) > 0 ? Math.min(480, Number(urlState.dur)) : 60;

  const participants = useMemo<Participant[]>(() => {
    if (urlState.z.trim()) {
      return urlState.z
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((raw, idx) => {
          const z = canonicalizeZone(raw, zones);
          const existing = savedParticipants.find((p) => p.zone === z);
          if (existing) return existing;
          const shortName = z.split("/").pop()?.replace(/_/g, " ") ?? z;
          return {
            id: `url-${idx}-${z}`,
            zone: z,
            label: shortName,
            workStart: 9,
            workEnd: 17,
            weekendDays: defaultWeekendForZone(z),
          };
        });
    }
    return savedParticipants;
  }, [urlState.z, savedParticipants, zones]);

  function updateParticipants(next: Participant[]) {
    setSavedParticipants(next);
    if (urlState.z) {
      setUrlState({ z: next.map((p) => p.zone).join(",") });
    }
  }

  function syncShareParams(patch: Partial<typeof urlState>) {
    setUrlState({
      d: activeDate,
      t: activeTime,
      from: activeFrom,
      z: participants.map((p) => p.zone).join(","),
      ...patch,
    });
  }

  const [searchFn, setSearchFn] = useState<SearchZonesFn | null>(null);
  useEffect(() => {
    if (!query.trim() || searchFn) return;
    let active = true;
    void loadOnce(() => import("../../lib/datetools/cities"))().then((mod) => {
      if (active) setSearchFn(() => mod.searchZones);
    });
    return () => {
      active = false;
    };
  }, [query, searchFn]);

  const searchMatches = useMemo(() => (searchFn ? searchFn(query, zones, 10) : []), [query, zones, searchFn]);

  function addZone(zoneId: string, labelHint?: string) {
    const canon = canonicalizeZone(zoneId, zones);
    if (participants.some((p) => p.zone === canon)) {
      setQuery("");
      setDropdownOpen(false);
      return;
    }
    const cityLabel = labelHint ? labelHint.split(",")[0].trim() : canon.split("/").pop()?.replace(/_/g, " ") ?? canon;
    const next: Participant = {
      id: `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      zone: canon,
      label: cityLabel,
      workStart: 9,
      workEnd: 17,
      weekendDays: defaultWeekendForZone(canon),
    };
    const updated = [...participants, next];
    setSavedParticipants(updated);
    setUrlState({
      d: activeDate,
      t: activeTime,
      from: activeFrom,
      z: updated.map((p) => p.zone).join(","),
    });
    setQuery("");
    setDropdownOpen(false);
  }

  function moveParticipant(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= participants.length) return;
    const next = [...participants];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    updateParticipants(next);
  }

  function updateParticipant(id: string, patch: Partial<Participant>) {
    updateParticipants(participants.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }

  function useCurrentMoment() {
    const now = new Date();
    const w = wallTime(now.getTime(), activeFrom);
    setUrlState({
      d: formatYmd(w),
      t: `${pad(w.h)}:${pad(w.min)}`,
      from: activeFrom,
      z: participants.map((p) => p.zone).join(","),
    });
  }

  const day = parseYmd(activeDate);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(activeTime);
  const resolution =
    day && timeMatch
      ? zonedToUtcDetailed(day.y, day.m, day.d, Number(timeMatch[1]), Number(timeMatch[2]), activeFrom)
      : null;

  const utc = resolution ? resolution.utc : NaN;
  const grid = useMemo(
    () => (day && participants.length ? meetingGridExtended(day, activeFrom, participants) : []),
    [day, activeFrom, participants],
  );
  const bestSlots = useMemo(() => bestOverlapSlots(grid, 3), [grid]);

  const scrubMinutes = parseMinutesFromTime(activeTime);
  const selectedHour = Math.floor(scrubMinutes / 60);

  const summaryText = useMemo(() => {
    if (!day || !resolution) return "";
    const lines = [`${meetingTitle} — ${activeDate} ${formatClock(resolution.resolvedWall.h, resolution.resolvedWall.min, use12h)} (${activeFrom})`];
    for (const p of participants) {
      const w = wallTime(resolution.utc, p.zone);
      const abbr = zoneAbbreviation(resolution.utc, p.zone);
      const off = formatOffset(offsetMinutes(resolution.utc, p.zone));
      lines.push(
        `• ${p.label || p.zone}: ${formatYmd(w)} ${formatClock(w.h, w.min, use12h)} ${abbr} (${off})`,
      );
    }
    return lines.join("\n");
  }, [day, resolution, meetingTitle, activeDate, activeFrom, participants, use12h]);

  const icsContent = useMemo(() => {
    if (!Number.isFinite(utc)) return "";
    return buildIcsEvent({
      title: meetingTitle,
      startUtcMs: utc,
      durationMinutes,
      description: summaryText,
      nowMs: nowMs || utc,
    });
  }, [utc, meetingTitle, durationMinutes, summaryText, nowMs]);

  const googleCalUrl = useMemo(() => {
    if (!Number.isFinite(utc)) return "#";
    return buildGoogleCalendarUrl({
      title: meetingTitle,
      startUtcMs: utc,
      durationMinutes,
      details: summaryText,
    });
  }, [utc, meetingTitle, durationMinutes, summaryText]);

  const zoneOptions = useMemo(() => {
    const set = new Set(zones);
    if (!set.has(activeFrom)) return [activeFrom, ...zones];
    return zones;
  }, [zones, activeFrom]);

  return (
    <div className="dt-stack">
      {/* Top toolbar */}
      <div className="dt-bar-between">
        <div className="dt-bar">
          <button type="button" className="dt-chip-btn" onClick={useCurrentMoment}>
            Set to Now
          </button>
          <ShareLinkButton label="Copy meeting link" />
          {summaryText && <CopyButton text={summaryText} label="Copy summary" />}
          {icsContent && (
            <button
              type="button"
              className="tk-btn tk-btn-ghost tk-btn-sm"
              onClick={() => downloadText(icsContent, "meeting.ics", "text/calendar")}
            >
              Download .ics
            </button>
          )}
          {Number.isFinite(utc) && (
            <a href={googleCalUrl} target="_blank" rel="noopener noreferrer" className="tk-btn tk-btn-ghost tk-btn-sm">
              Google Calendar
            </a>
          )}
        </div>
        <div className="dt-bar">
          <Toggle label="12-hour clock" checked={use12h} onChange={setUse12h} />
          <Toggle label="Live clocks" checked={showLive} onChange={setShowLive} />
        </div>
      </div>

      {/* Inputs */}
      <div className="tk-fields">
        <Field label="Date">
          <input
            type="date"
            value={activeDate}
            onChange={(e) => syncShareParams({ d: e.target.value })}
          />
        </Field>
        <Field label="Time">
          <input
            type="time"
            value={activeTime}
            onChange={(e) => syncShareParams({ t: e.target.value })}
          />
        </Field>
        <Field label="Base time zone">
          <select
            value={activeFrom}
            onChange={(e) => syncShareParams({ from: e.target.value })}
          >
            {zoneOptions.map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Add city, zone or abbreviation" hint="e.g. Lahore, Islamabad, Mumbai, NYC, PST, GMT+5">
          <div className="dt-search-box">
            <input
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-controls="dt-zone-listbox"
              value={query}
              placeholder="Search city or time zone…"
              aria-label="Search city or time zone"
              aria-expanded={dropdownOpen}
              onFocus={() => setDropdownOpen(true)}
              onBlur={() => setTimeout(() => setDropdownOpen(false), 180)}
              onChange={(e) => {
                setQuery(e.target.value);
                setDropdownOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchMatches[0]) {
                  e.preventDefault();
                  addZone(searchMatches[0].zone, searchMatches[0].label);
                } else if (e.key === "Escape") {
                  setDropdownOpen(false);
                }
              }}
            />
            {dropdownOpen && searchMatches.length > 0 && (
              <ul id="dt-zone-listbox" className="dt-suggestions" role="listbox" aria-label="Matching time zones">
                {searchMatches.map((m) => (
                  <li key={`${m.zone}-${m.label}`}>
                    <button
                      type="button"
                      className="dt-suggestion"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        addZone(m.zone, m.label);
                      }}
                    >
                      <span>{m.label}</span>
                      <small>{m.sublabel}</small>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Field>
      </div>

      {/* Scrub timeline + calendar event details */}
      <div className="tk-fields">
        <Slider
          label={`Scrub time in ${activeFrom}`}
          min={0}
          max={23 * 60 + 45}
          step={15}
          value={scrubMinutes}
          onChange={(val) => syncShareParams({ t: minutesToTimeStr(val) })}
          hint={`Selected: ${formatClock(Math.floor(scrubMinutes / 60), scrubMinutes % 60, use12h)}`}
        />
        <Field label="Meeting title (for calendar export)">
          <input
            type="text"
            value={meetingTitle}
            onChange={(e) => syncShareParams({ title: e.target.value })}
            placeholder="Team Meeting"
          />
        </Field>
        <Field label="Duration (minutes)">
          <input
            type="number"
            min={15}
            max={480}
            step={15}
            value={durationMinutes}
            onChange={(e) => syncShareParams({ dur: e.target.value })}
          />
        </Field>
      </div>

      {/* Explicit DST gap/overlap notice */}
      {resolution?.status === "gap" && (
        <p className="dt-notice is-warn" role="status">
          <strong>DST Gap:</strong> {activeTime} does not exist on {activeDate} in {activeFrom} because clocks spring
          forward. Adjusted to{" "}
          <strong>{formatClock(resolution.resolvedWall.h, resolution.resolvedWall.min, use12h)}</strong>.
        </p>
      )}
      {resolution?.status === "overlap" && (
        <p className="dt-notice" role="status">
          <strong>DST Overlap:</strong> {activeTime} occurs twice on {activeDate} in {activeFrom} (clocks fall back).
          Showing the earlier occurrence.
        </p>
      )}

      {!day || !timeMatch || !resolution ? (
        <p className="tk-error">Pick a valid date and time.</p>
      ) : participants.length === 0 ? (
        <EmptyState
          title="No time zones selected"
          description="Search for a city above or restore the default cities to compare times."
          action={
            <button type="button" className="tk-btn tk-btn-sm" onClick={() => updateParticipants(DEFAULT_PARTICIPANTS)}>
              Restore default cities
            </button>
          }
        />
      ) : (
        <>
          {/* Converted zone table with live clocks, DST info, custom names, working hours & reorder */}
          <div className="tk-table-wrap">
            <table className="tk-table">
              <caption>
                {activeDate} {formatClock(resolution.resolvedWall.h, resolution.resolvedWall.min, use12h)} in{" "}
                {activeFrom}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Label / Zone</th>
                  <th scope="col">Selected time</th>
                  {showLive && <th scope="col">Live clock</th>}
                  <th scope="col">Offset &amp; DST</th>
                  <th scope="col">Work hours</th>
                  <th scope="col">Weekend</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {participants.map((p, idx) => {
                  const w = wallTime(utc, p.zone);
                  const liveMs = nowMs || utc;
                  const liveW = wallTime(liveMs, p.zone);
                  const abbr = zoneAbbreviation(utc, p.zone);
                  const off = formatOffset(offsetMinutes(utc, p.zone));
                  const dst = dstStatus(utc, p.zone);
                  const weekendArr = p.weekendDays ?? defaultWeekendForZone(p.zone);
                  const isFriSat = weekendArr.includes(5) && weekendArr.includes(6);

                  return (
                    <tr
                      key={p.id}
                      draggable
                      onDragStart={() => setDragIndex(idx)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (dragIndex !== null && dragIndex !== idx) {
                          const next = [...participants];
                          const [moved] = next.splice(dragIndex, 1);
                          next.splice(idx, 0, moved);
                          updateParticipants(next);
                        }
                        setDragIndex(null);
                      }}
                    >
                      <td>
                        <input
                          type="text"
                          aria-label={`Label for ${p.zone}`}
                          value={p.label ?? ""}
                          onChange={(e) => updateParticipant(p.id, { label: e.target.value })}
                          style={{
                            width: "130px",
                            padding: "4px 8px",
                            border: "1px solid var(--tk-border)",
                            borderRadius: "6px",
                            background: "var(--tk-surface)",
                            color: "var(--tk-text)",
                            fontWeight: 700,
                          }}
                        />
                        <div className="tk-muted" style={{ fontSize: "12px" }}>
                          {p.zone}
                        </div>
                      </td>
                      <td>
                        <strong>{formatClock(w.h, w.min, use12h)}</strong>
                        {shiftLabel(dayNumber(w) - dayNumber(day))}
                        <div className="tk-muted" style={{ fontSize: "12px" }}>
                          {WEEKDAY_SHORT[weekday(w)]} {formatYmd(w)}
                        </div>
                      </td>
                      {showLive && (
                        <td>
                          {mounted && nowMs > 0 ? (
                            <>
                              <strong>{formatClockWithSec(liveW.h, liveW.min, Math.floor((liveMs / 1000) % 60), use12h)}</strong>
                              <div className="tk-muted" style={{ fontSize: "12px" }}>
                                {formatYmd(liveW)}
                              </div>
                            </>
                          ) : (
                            <span className="tk-muted">—</span>
                          )}
                        </td>
                      )}
                      <td>
                        <div>
                          {abbr} ({off})
                        </div>
                        <div style={{ marginTop: "4px" }}>
                          {dst.observesDst ? (
                            <span className={`dt-badge ${dst.isDst ? "is-dst" : ""}`}>
                              {dst.isDst ? "DST active" : "Standard time"}
                            </span>
                          ) : (
                            <span className="dt-badge">No DST</span>
                          )}
                        </div>
                        {dst.nextTransition && (
                          <div className="tk-muted" style={{ fontSize: "11px", marginTop: "2px" }}>
                            Next change: {formatYmd(wallTime(dst.nextTransition.utcMs, p.zone))}
                          </div>
                        )}
                      </td>
                      <td>
                        <div className="dt-bar" style={{ justifyContent: "flex-end", gap: "4px" }}>
                          <select
                            aria-label={`Work start for ${p.label || p.zone}`}
                            value={p.workStart}
                            onChange={(e) => updateParticipant(p.id, { workStart: Number(e.target.value) })}
                            style={{ padding: "4px", borderRadius: "6px", border: "1px solid var(--tk-border)" }}
                          >
                            {Array.from({ length: 24 }, (_, h) => (
                              <option key={h} value={h}>
                                {pad(h)}:00
                              </option>
                            ))}
                          </select>
                          <span>–</span>
                          <select
                            aria-label={`Work end for ${p.label || p.zone}`}
                            value={p.workEnd}
                            onChange={(e) => updateParticipant(p.id, { workEnd: Number(e.target.value) })}
                            style={{ padding: "4px", borderRadius: "6px", border: "1px solid var(--tk-border)" }}
                          >
                            {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => (
                              <option key={h} value={h}>
                                {pad(h)}:00
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td>
                        <select
                          aria-label={`Weekend for ${p.label || p.zone}`}
                          value={isFriSat ? "fri-sat" : weekendArr.length === 1 ? "fri" : "sat-sun"}
                          onChange={(e) => {
                            const val = e.target.value;
                            const nextW = val === "fri-sat" ? [5, 6] : val === "fri" ? [5] : [6, 0];
                            updateParticipant(p.id, { weekendDays: nextW });
                          }}
                          style={{ padding: "4px", borderRadius: "6px", border: "1px solid var(--tk-border)" }}
                        >
                          <option value="sat-sun">Sat–Sun</option>
                          <option value="fri-sat">Fri–Sat (Gulf)</option>
                          <option value="fri">Fri only</option>
                        </select>
                      </td>
                      <td>
                        <div className="dt-bar" style={{ justifyContent: "flex-end", gap: "4px" }}>
                          <button
                            type="button"
                            className="tk-btn tk-btn-ghost tk-btn-sm"
                            aria-label={`Move ${p.label || p.zone} up`}
                            disabled={idx === 0}
                            onClick={() => moveParticipant(idx, -1)}
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            className="tk-btn tk-btn-ghost tk-btn-sm"
                            aria-label={`Move ${p.label || p.zone} down`}
                            disabled={idx === participants.length - 1}
                            onClick={() => moveParticipant(idx, 1)}
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            className="tk-btn tk-btn-ghost tk-btn-sm"
                            onClick={() => updateParticipants(participants.filter((x) => x.id !== p.id))}
                          >
                            Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Best overlap finder */}
          {bestSlots.length > 0 && (
            <section aria-labelledby="dt-overlap-head">
              <h2 id="dt-overlap-head">Best meeting hours for everyone</h2>
              <div className="dt-card-grid">
                {bestSlots.map((slot) => {
                  const baseTimeStr = formatClock(slot.baseHour, 0, use12h);
                  const perfect = slot.allWork;
                  return (
                    <div key={slot.baseHour} className="dt-subcard">
                      <div className="dt-bar-between">
                        <strong>
                          {baseTimeStr} ({activeFrom.split("/").pop()?.replace(/_/g, " ")})
                        </strong>
                        <span className={`dt-badge ${perfect ? "is-ok" : ""}`}>
                          {slot.workCount}/{participants.length} in work hours
                        </span>
                      </div>
                      <ul style={{ margin: "8px 0 12px", paddingLeft: "18px", fontSize: "13px" }}>
                        {participants.map((p, i) => {
                          const c = slot.cells[i];
                          return (
                            <li key={p.id}>
                              {p.label || p.zone}: <strong>{formatClock(c.hour, c.minute, use12h)}</strong>
                              {shiftLabel(c.dayShift)} {c.isWeekend ? "(Weekend)" : ""}
                            </li>
                          );
                        })}
                      </ul>
                      <button
                        type="button"
                        className="tk-btn tk-btn-ghost tk-btn-sm"
                        onClick={() => syncShareParams({ t: `${pad(slot.baseHour)}:00` })}
                      >
                        Select {baseTimeStr}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 24-hour Meeting Planner Grid */}
          <section aria-labelledby="dt-grid-head">
            <h2 id="dt-grid-head">24-hour meeting planner</h2>
            <p className="tk-muted">
              Each row is one hour of {activeDate} in {activeFrom}. ✓ = inside working hours, ~ = early/evening edge,
              W = local weekend, blank = night. ★ marks slots where everyone is inside working hours.
            </p>
            <DataTable
              columns={["Match", ...participants.map((p) => p.label || p.zone)]}
              rows={grid.map((r) => [
                r.baseHour === selectedHour ? (r.allWork ? "★▶" : "▶") : r.allWork ? "★" : "",
                ...r.cells.map((c) => {
                  const tag =
                    c.kind === "work" ? "✓" : c.kind === "edge" ? "~" : c.kind === "weekend" ? "W" : "";
                  return `${formatClock(c.hour, c.minute, use12h)}${shiftLabel(c.dayShift)} ${tag}`.trim();
                }),
              ])}
              csvName="meeting-planner.csv"
            />
          </section>
        </>
      )}
    </div>
  );
}
