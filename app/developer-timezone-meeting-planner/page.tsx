import type { Faq } from "#shared/seo";
import { ToolPage, type Step } from "#shared/ui";
import { pageMetadata } from "#shared/seo";
import { site } from "../../site.config";
import { Tool } from "./Tool";

const SLUG = "developer-timezone-meeting-planner";
export const metadata = pageMetadata(site, SLUG);

const STEPS: Step[] = [
  {
    title: "Pick a date, time, and base zone",
    text: "Start with today or any future meeting date, choose the time (or drag the 15-minute timeline slider), and pick your home city or IANA time zone.",
  },
  {
    title: "Add team cities or abbreviations",
    text: "Search by city name (Lahore, Islamabad, Dubai, London, NYC), region, or abbreviation (PKT, PST, EST, GMT+5) to add participants side by side.",
  },
  {
    title: "Set working hours and weekends",
    text: "Customize each person's work window and weekend days (including Friday–Saturday for Gulf teams) so the overlap finder ranks genuinely usable slots.",
  },
  {
    title: "Share link or export to calendar",
    text: "Copy a shareable meeting link that restores your exact zones and time, copy a formatted summary for Slack/WhatsApp, or download an .ics invite.",
  },
];

const FAQS: Faq[] = [
  {
    q: "What time is it in Pakistan when it is 9 am in London?",
    a: "Pakistan Standard Time (PKT, UTC+05:00) does not observe daylight saving time. When London is on Greenwich Mean Time (GMT, UTC+00:00 in winter), 9:00 AM in London is 2:00 PM (14:00) in Pakistan (+5 hours). When London is on British Summer Time (BST, UTC+01:00 from late March to late October), 9:00 AM in London is 1:00 PM (13:00) in Pakistan (+4 hours).",
  },
  {
    q: "How do I find a meeting time across time zones?",
    a: "Add every participant's city above and adjust their working hours and weekend convention. The Best Meeting Hours cards automatically rank all 24 hours by how many people are in their active workday without hitting night hours or local weekends.",
  },
  {
    q: "Does Pakistan observe daylight saving time?",
    a: "No. Pakistan stays on Pakistan Standard Time (UTC+05:00) year-round. Because countries such as the UK, EU, US, and Australia shift their clocks twice a year, the time difference between Pakistan and those regions changes by one hour every spring and autumn.",
  },
  {
    q: "What is the difference between GMT and UTC?",
    a: "UTC (Coordinated Universal Time) is the modern atomic time standard used by computers, aviation, and IANA time zones, while GMT (Greenwich Mean Time) is a time zone used in the UK during winter. Both share the same UTC+00:00 offset, though GMT shifts to BST (UTC+01:00) in summer while UTC never changes.",
  },
  {
    q: "How do I send a meeting time that converts for everyone?",
    a: "Click 'Copy meeting link' to share a URL encoding your exact date, time, and city list, or download the universal .ics calendar file. Because .ics files store DTSTART and DTEND in UTC, every recipient's calendar app converts the invite into their local time zone automatically.",
  },
];

const ABOUT = (
  <>
    <h2>How IANA time zones, DST, and global meeting planning work</h2>
    <p>
      Unlike fixed abbreviations such as &ldquo;PST&rdquo;—which can mean either Pacific Standard Time (UTC−08:00) or
      Pakistan Standard Time (UTC+05:00)—modern browsers and calendars rely on the{" "}
      <strong>IANA Time Zone Database</strong> (for example, <code>Asia/Karachi</code>, <code>Europe/London</code>, and{" "}
      <code>America/New_York</code>). An IANA identifier tracks historical and upcoming Daylight Saving Time (DST)
      transitions, half-hour offsets like India (<code>UTC+05:30</code>), and 45-minute offsets like Nepal (
      <code>UTC+05:45</code>) or the Chatham Islands (<code>UTC+12:45</code> / <code>+13:45</code>).
    </p>
    <h3>Understanding DST gaps and overlaps</h3>
    <p>
      Twice a year in DST-observing regions, local wall-clock times behave non-linearly. On a{" "}
      <strong>spring-forward</strong> day (for example, 02:00 jumping directly to 03:00), times in the skipped hour do
      not exist; this planner explicitly flags the gap and advances the time by the transition length. On a{" "}
      <strong>fall-back</strong> day, the repeated hour occurs twice—once in daylight time and once in standard time—and
      the converter alerts you while choosing the earlier instant by default.
    </p>
    <h3>Popular time zone differences at a glance</h3>
    <ul>
      <li>
        <strong>Pakistan (PKT, UTC+05:00) ↔ Dubai / UAE (GST, UTC+04:00):</strong> Pakistan is always{" "}
        <strong>1 hour ahead</strong> of Dubai and Abu Dhabi (no DST in either country).
      </li>
      <li>
        <strong>Pakistan ↔ Riyadh / Saudi Arabia (AST, UTC+03:00):</strong> Pakistan is always{" "}
        <strong>2 hours ahead</strong> of Saudi Arabia, Qatar, and Kuwait.
      </li>
      <li>
        <strong>Pakistan ↔ London (GMT / BST):</strong> Pakistan is <strong>5 hours ahead</strong> in winter (GMT) and{" "}
        <strong>4 hours ahead</strong> in summer (BST).
      </li>
      <li>
        <strong>Pakistan ↔ New York (EST / EDT):</strong> Pakistan is <strong>10 hours ahead</strong> in winter (EST,
        UTC−05:00) and <strong>9 hours ahead</strong> in summer (EDT, UTC−04:00).
      </li>
    </ul>
    <h3>Cross-timezone meeting etiquette</h3>
    <p>
      When coordinating across Europe, South Asia, and North America, rotate inconvenient early or late slots so one
      region does not always take midnight calls. Watch out for Friday–Saturday weekends in Gulf countries (UAE, Saudi
      Arabia, Qatar) versus Saturday–Sunday elsewhere, and always export meetings in UTC via an <code>.ics</code> file
      so nobody misreads AM/PM or summer clock shifts. Everything runs 100% locally in your browser via standard{" "}
      <code>Intl</code> APIs with zero data uploaded.
    </p>
  </>
);

export default function Page() {
  return (
    <ToolPage site={site} slug={SLUG} steps={STEPS} faqs={FAQS} about={ABOUT}>
      <Tool />
    </ToolPage>
  );
}
