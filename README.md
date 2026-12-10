# Developer and Text Utilities (toolvanta-devutils.netlify.app)

Developer and Text Utilities is a pocket toolbox of 19 small, sharp utilities for developers, marketers and office users: decode a JWT, check colour contrast, plan a meeting across time zones, clean a list of 40,000 lines, generate UUIDs, format SQL or make Pakistani test data. Every tool runs in the browser, so tokens, passwords and customer lists never leave the device. This README is the build prompt: an AI agent given only this file must be able to finish the site to the standard described here.

## 1. Project at a glance

| Item | Value |
|---|---|
| Folder | `.` (repo root) |
| Live URL | https://toolvanta-devutils.netlify.app |
| Category | C. Developer & Data |
| Sister projects | CSV Toolkit (csvbench.netlify.app), JSON & Data Converter (jsonbench.netlify.app), Developer Code Converters (toolvanta-codeconvert.netlify.app), SEO Toolkit (seokit.netlify.app) |
| Local dev port | 4198 (`npm run dev`, `next dev -p 4198`) |
| Tools ready | 6 of 19: Color contrast checker with fixes, JWT decoder with expiry check, Developer timezone meeting planner, Duplicate line remover, Find and replace in bulk text, UUID/ULID/NanoID generator |
| Audience 1: developers | Backend and frontend developers who need a JWT decoded, a bcrypt hash checked, IDs generated or SQL tidied in ten seconds, without pasting secrets into an unknown server |
| Audience 2: remote teams | Developers and project managers in Pakistan working with clients in the UK, US and Gulf, who need one meeting time that respects everyone's working hours and weekends (Fri-Sat in the Gulf) |
| Audience 3: marketers and office users | People cleaning a WhatsApp contact export, a list of emails from an event in Lahore or a spreadsheet column with duplicates, who need clean lines out, not a programming lesson |
| Audience 4: designers and accessibility reviewers | People checking text and UI colours against WCAG 2.2 and wanting the nearest passing colour, not just a fail |
| One-line promise | The small jobs between your real work, done in seconds, with nothing sent anywhere |

## 2. Prompt for the AI agent

You are building Developer and Text Utilities at toolvanta-devutils.netlify.app, a Next.js static-export site in the monorepo folder `.` (repo root). It holds 19 utilities. Six are finished and described in section 3; keep every feature they have. The other 13 are specified in full in section 3. Your goal is to make each one the utility a person keeps pinned in a browser tab.

The users are mid-task and impatient. A developer has a 401 and wants to know if the token expired. A project manager in Islamabad needs a 30-minute slot that works for London and Dallas. A marketer has 3,000 phone numbers in five formats and needs one clean `+92` list. A QA engineer needs 500 rows of realistic Pakistani names, CNIC-format numbers and mobile numbers that are clearly fake. They want the answer on the first screen, with sensible defaults and no sign-up.

The standard to beat is the typical "online tools" site: dozens of thin pages with one textarea, ads in the middle of the work area, results that need a second click, servers that receive your token or password, and no handling of edge cases. Beat it with complete options, plain error messages, keyboard speed, and a clear privacy promise that is actually true.

Hard constraints:

- Browser only. No server, uploads, database or paid API. No AI model calls: "Git command from plain English" works from a local, hand-written phrase library. The API response time tester only calls URLs the user types, from the user's own browser, and explains CORS limits honestly.
- Next.js `output: "export"`. Page files are server components with the H1, intro, steps, FAQ and JSON-LD rendered at build time; tools are client islands; heavy work runs in Web Workers.
- English plus 10 locales (`es`, `pt`, `fr`, `de`, `ru`, `ar`, `ur`, `hi`, `id`, `zh`), per section 6.
- The identity in section 5: Unbounded headings, PT Sans body, brand `#64748B` slate with electric yellow highlights, the sidebar layout and the caret marker. Replace the current shared default fonts and the `#ea897b` accent.
- The SEO in sections 7 and 8, using the given titles and descriptions.
- The quality bar in section 9.

Order of work:

1. Build the sidebar shell and identity, then move the six finished tools into it without losing features or their saved `localStorage` data.
2. Add missing tests for `lib/encodehash/jwt.ts` and `lib/encodehash/ids.ts`.
3. Build the coming-soon tools in the build order at the end of section 3, marking each `ready: true` only when its tests pass and its page copy is written.
4. Add locales, then SEO, then the bundle check and Lighthouse.
5. Work through section 10 until every box is ticked.

## 3. Tools and features

| # | Tool | Route | Status | Priority |
|---|---|---|---|---|
| 1 | Git command from plain English | `/` | Coming soon | P1 |
| 2 | Environment variable doc generator | `/environment-variable-doc-generator/` | Coming soon | P3 |
| 3 | Color contrast checker with fixes | `/color-contrast-checker-with-fixes/` | Finished | P1 (upgrade) |
| 4 | JWT decoder with expiry check | `/jwt-decoder-with-expiry-check/` | Finished | P1 (upgrade) |
| 5 | Base64 image preview | `/base64-image-preview/` | Coming soon | P2 |
| 6 | Bcrypt hash tester | `/bcrypt-hash-tester/` | Coming soon | P1 |
| 7 | Password policy tester | `/password-policy-tester/` | Coming soon | P3 |
| 8 | API response time tester | `/api-response-time-tester/` | Coming soon | P3 |
| 9 | Mock JSON API from schema | `/mock-json-api-from-schema/` | Coming soon | P3 |
| 10 | Developer timezone meeting planner | `/developer-timezone-meeting-planner/` | Finished | P1 (upgrade) |
| 11 | JSON diff checker | `/json-diff-checker/` | Coming soon | P2 |
| 12 | Duplicate line remover | `/duplicate-line-remover/` | Finished | P1 (upgrade) |
| 13 | Find and replace in bulk text | `/find-and-replace-in-bulk-text/` | Finished | P1 (upgrade) |
| 14 | Phone number list formatter | `/phone-number-list-formatter/` | Coming soon | P1 |
| 15 | Email list extractor and cleaner | `/email-list-extractor-and-cleaner/` | Coming soon | P1 |
| 16 | Regex generator from examples | `/regex-generator-from-examples/` | Coming soon | P2 |
| 17 | UUID/ULID/NanoID generator | `/uuid-ulid-nanoid-generator/` | Finished | P1 (upgrade) |
| 18 | SQL formatter with dialects | `/sql-formatter-with-dialects/` | Coming soon | P1 |
| 19 | Fake data with local formats | `/fake-data-with-local-formats/` | Coming soon | P2 |

Shared rules for the coming-soon tools, so each spec only lists what differs:

- **Text tools** (phone list, email list, regex generator) reuse the existing textnook workspace in `app/_components/textnook/`: shared text in `localStorage` key `tidytext.text` (saved up to 200,000 characters), Undo (20 steps), file open up to 50 MB, Use output as input, and Web Worker processing above 300,000 characters.
- **Other tools** save their input and options under `devutils:<tool-slug>` with a Reset button. Secrets (passwords, bcrypt inputs, tokens) are never saved, and the page says so beside the field.
- **Privacy note pattern:** a one-line note under the tool saying what stays in memory, what is saved in `localStorage`, and that nothing is uploaded.

### 3.1 Git command from plain English (`/`)

The home tool. Type what you want to do in plain words and get the git command, what it does, and how risky it is.

- **Default flow:** the box shows "undo my last commit but keep the changes". The result is `git reset --soft HEAD~1`, an explanation line by line, a risk badge (Safe, Rewrites local history, Rewrites shared history, Destroys work) and the undo path (`git reset ORIG_HEAD` or reflog).
- **Inputs and controls:** a single text field (up to 300 characters) with suggestions as you type; optional fields that fill placeholders: branch name, remote name (default `origin`), file path, commit count (1 to 50), commit hash; shell (bash or PowerShell, affects quoting); "Already pushed?" toggle that changes the recommended command (for example `git revert` instead of `reset`).
- **Outputs:** the command in a copyable block; each part of the command explained; risk badge; "Before you run" checklist for risky commands (for example "run `git status` and stash uncommitted work"); 2 alternative commands where they exist; a link to the official git-scm.com page for that command.
- **Advanced options:** show the newer `git switch` and `git restore` forms or the classic `checkout` forms; include `--dry-run` where the command supports it.
- **Validation and edge cases:** no match shows the 5 closest intents from the library rather than a guess; dangerous intents (`push --force` to `main`, `clean -fdx`, `reset --hard`) always show the risk badge and recommend `--force-with-lease`; branch names are checked against git's ref-name rules (no spaces, no `..`, no trailing `.lock`); phrases in Roman Urdu such as "last commit wapas karo" match through a synonym list.
- **Presets and examples:** undo last commit, rename a branch locally and on the remote, delete a remote branch, squash the last 3 commits, change the last commit message, discard changes to one file, stash including untracked files, find which commit introduced a bug (`bisect`), cherry-pick a commit, sync a fork with upstream.
- **Formula or method:** a hand-written intent library in `lib/git/intents.ts` (about 120 intents), each with trigger phrases, slots, the command template, an explanation, a risk level and a source link. Matching is local: normalise text, expand synonyms, score by token overlap and slot fit. No AI service. Every command is checked against the git documentation for the version noted in the file header and tested in a scratch repository before launch.

### 3.2 Environment variable doc generator (`/environment-variable-doc-generator/`)

- **Default flow:** a sample `.env.example` for a Next.js app (database URL, NextAuth secret, SMTP settings, public analytics ID) becomes a Markdown table: name, required, default, description, example and where it is exposed.
- **Inputs and controls:** paste `.env`, `.env.example`, `docker-compose` `environment:` block or a `process.env.X` usage list from code; comment convention (`# description` above a line, `# @required`, `# @default 3000`); output format (Markdown table, README section, JSON, a typed `env.ts` with Zod).
- **Outputs:** generated docs, copy, download `.md`, `.json` or `env.ts`; a summary of variables missing descriptions.
- **Advanced options:** group by prefix (`DB_`, `SMTP_`); mark `NEXT_PUBLIC_`, `VITE_` and `PUBLIC_` variables as "exposed to the browser" with a warning badge; mask values in the example column.
- **Validation and edge cases:** real-looking secrets in a pasted `.env` (keys starting `sk_live_`, `AKIA`, long base64 strings) trigger a warning and are masked automatically; duplicate names; quoted values with `#` inside; multi-line values; `export` prefixes; Windows line endings.
- **Presets and examples:** Next.js app, Laravel `.env`, Django settings, Docker Compose service.
- **Formula or method:** dotenv line syntax as documented by the dotenv project; framework prefixes from the official Next.js and Vite docs.
- **Privacy note:** values are masked in output by default, and the pasted file is never saved to `localStorage`, only the options.

### 3.3 Color contrast checker with fixes (`/color-contrast-checker-with-fixes/`) - Finished

Existing features:

**Tabs:** Checker, Palette matrix, Text on image and Focus indicator.

**Checker input**

- Foreground and background each have a text box, a native colour picker and, where supported, an eyedropper button.
- Accepts hex (3, 4, 6 or 8 digits, `#` optional), `rgb()`/`rgba()`, `hsl()`/`hsla()`, `hwb()`, `oklab()`, `oklch()`, CSS colour names and `transparent`.
- A translucent background asks for the colour behind it (white by default); a translucent foreground is composited over the background before measuring.
- Swap button and a share link (`?fg=...&bg=...`) that preloads both colours.
- Last colours, sample text, adjust target and fix settings persist in `localStorage` (`contrast-check:checker`).

**Checker results**

- WCAG 2.2 contrast ratio from relative luminance, floored to 2 decimals (4.499 never passes 4.5), with the unrounded value to 4 places.
- Pass and fail table: normal text (AA 4.5:1, AAA 7:1), large text (AA 3:1, AAA 4.5:1; 24 px, or 18.66 px bold) and UI components and graphics (1.4.11, 3:1).
- Informational APCA Lc score (independent implementation of APCA 0.0.98G-4g, signed for dark or light text) with a plain-language use level and a table of pass or needed Lc for 12 to 48 px at weights 400 and 700. Labelled as a WCAG 3 draft, not a requirement.
- Live preview at 12, 16, 24 and 32 px, regular and bold, with editable sample text.

**Suggest a fix**

- Adjust foreground or background against a target: AA normal, AAA normal, AA large, AAA large, UI 3:1, APCA Lc 60 or Lc 75.
- Finds the nearest passing colour by moving OKLCH lightness only (hue and chroma kept), searching lighter and darker, then bisecting for the smallest change; candidates are rounded to whole 0 to 255 channels so the hex really passes.
- Shows current and suggested swatches, new ratio, lightness change and CIEDE2000 difference; Use this colour and Copy hex; a message when no lightness can reach the target.

**Other tabs**

- Palette matrix: up to 24 colours in any supported format, a grid of every pair labelled AAA, AA, AA Large or Fail, a summary badge, translucent colours flattened over white, download CSV or PNG, persisted in `contrast-check:matrix`.
- Text on image: load PNG, JPEG, WebP, GIF or SVG (scaled to at most 900 px on the long side), set a text colour and position a box with four percentage sliders. Reports worst and best ratio, the worst pixel colour and the share of sampled pixels under 4.5:1 and under 3:1.
- Focus indicator: checks WCAG 2.4.13 Focus Appearance (AAA) from focus, adjacent and unfocused colours plus component size and outline thickness (3:1 contrast and at least a 2 CSS px perimeter area).

**History, accessibility, privacy:** the last 20 pairs saved on request (restore, remove, clear all); results announced through `aria-live`; tables with captions and header scopes; images never leave the browser.

**Tests:** `lib/huedesk/contrast-check/` has `wcag`, `cvd` and `tools` test files.

**Upgrades:**

1. Colour-vision simulation in the Checker tab using the existing `cvd.ts` module (protanopia, deuteranopia, tritanopia, achromatopsia), showing the pair as each group sees it.
2. "Fix both" mode that moves foreground and background together for the smallest total CIEDE2000 change.
3. Import a palette from a CSS file or Tailwind config (`--name: #hex` and `colors: {}` objects) into the matrix.
4. Export passing pairs from the matrix as CSS custom properties or a design-token JSON.
5. Add the Tailwind default palette and the site's own tokens as quick presets.
6. Keyboard shortcut to swap (Alt+S) and to copy the fix (Alt+C), listed in a help popover.

### 3.4 JWT decoder with expiry check (`/jwt-decoder-with-expiry-check/`) - Finished

Existing features:

**Decode and verify tab**

- Paste a JWT (a leading "Bearer " is stripped); header and payload decoded from Base64URL and pretty-printed.
- Clear errors for the wrong number of parts, invalid Base64URL or JSON, a header that is not an object, and a 100,000 character limit.
- Status recalculated every second: expired, not yet valid (`nbf`), valid, valid with `nbf` reached, no expiry, or `exp` of the wrong type.
- `iat`, `nbf` and `exp` shown as raw seconds, UTC ISO date and local date and time.
- Flags millisecond values used as seconds, values out of date range, and time claims stored as strings (ignored with a warning).
- HS256, HS384 and HS512 signature verification with the typed secret, using Web Crypto HMAC and a constant-time comparison; verified or invalid message.
- `alg: "none"` warns that the token is unsigned; other algorithms (RS256 and so on) report that only HS algorithms can be verified.

**Build and sign tab**

- Choose HS256, HS384 or HS512, enter a secret and a JSON object payload (sample prefilled); the signed token builds live with `typ: "JWT"` and copy.
- Errors for invalid JSON or a non-object payload; a tip when the secret is empty.

**Privacy:** tokens and secrets are processed only in the browser and not stored; a note explains that a JWT payload is encoded, not encrypted.

**Upgrades:**

1. Verify RS256, RS384, RS512, ES256, ES384 and PS256 with a pasted PEM public key or a pasted JWKS JSON (Web Crypto `importKey`), still with no network request.
2. Claim explanations: a table naming each registered claim (`iss`, `sub`, `aud`, `jti`) and common custom ones, with the value.
3. Clock-skew setting (0 to 300 seconds) for the expiry status, since servers often allow 60 seconds of leeway.
4. Coloured token view: header, payload and signature segments coloured so people can see the three parts.
5. Add unit tests for `lib/encodehash/jwt.ts` with real tokens (expired, `nbf` in future, ms-based `exp`, `alg: none`, HS512 known vector).
6. "Copy as cURL header" for the built token (`-H "Authorization: Bearer ..."`).

### 3.5 Base64 image preview (`/base64-image-preview/`)

- **Default flow:** a small PNG data URI is decoded and shown, with type, dimensions and byte size.
- **Inputs and controls:** paste a data URI or raw Base64 (with or without line breaks), or drop an image to encode (PNG, JPEG, WebP, GIF, SVG, AVIF, ICO; up to 10 MB); direction (decode or encode); output for encode: data URI, raw Base64, CSS `background-image`, HTML `<img>`, Markdown image.
- **Outputs:** preview on a checkerboard (transparency visible) with light and dark backgrounds; detected MIME type from magic bytes; width, height, decoded bytes and Base64 length (and the 33 percent overhead stated); download the image; copy each snippet.
- **Advanced options:** SVG output as URL-encoded data URI (usually smaller than Base64), with the size comparison shown.
- **Validation and edge cases:** a declared MIME type that does not match the magic bytes; invalid characters (shows the first bad position); Base64URL alphabet (`-`, `_`) accepted; missing padding repaired; SVG with `<script>` shown only as an `<img>` (scripts cannot run) with a warning; very large strings decoded in a worker.
- **Presets and examples:** tiny PNG icon, SVG logo, a GIF spinner.
- **Formula or method:** RFC 4648 Base64 and Base64URL; file signatures from published magic-byte tables.

### 3.6 Bcrypt hash tester (`/bcrypt-hash-tester/`)

- **Default flow:** a sample password and its `$2b$10$...` hash are loaded; the page shows "Match" and how long verification took.
- **Inputs and controls:** Hash tab: password (show or hide), cost factor (4 to 15, default 10, with an estimated time on this device), prefix (`$2b$` default, `$2a$`, `$2y$`); Verify tab: password and hash.
- **Outputs:** the hash with copy; a breakdown of the hash (algorithm prefix, cost, 22-character salt, 31-character hash); match or no match; measured time in ms.
- **Advanced options:** batch verify (one password against up to 20 hashes) for checking a migration sample.
- **Validation and edge cases:** passwords over 72 bytes are truncated by bcrypt: warn and show the byte count (UTF-8, so Urdu text counts more bytes than characters); malformed hashes; cost 15 can take seconds, so it runs in a worker with a Cancel button; `$2x$` and `$2y$` differences explained.
- **Presets and examples:** a Laravel `$2y$` hash, a Node `bcrypt` `$2b$` hash.
- **Formula or method:** bcrypt as published by Provos and Mazieres, via the `bcryptjs` library in a worker; verify against known test vectors.
- **Privacy note:** passwords and hashes are kept in memory only, never in `localStorage`.

### 3.7 Password policy tester (`/password-policy-tester/`)

- **Default flow:** a policy preset (minimum 12 characters, no common passwords) is loaded; typing a password shows which rules pass, an entropy estimate and a plain verdict.
- **Inputs and controls:** password field (shown as dots, with a reveal toggle); policy builder: minimum length (1 to 128), maximum length, required character classes (lower, upper, digit, symbol), "no more than N repeated characters", block common passwords (on), block passwords containing the username or email (fields provided), block keyboard sequences (`qwerty`, `123456`); bulk mode: test a list of candidate passwords (one per line) against the policy.
- **Outputs:** checklist with pass or fail per rule; estimated guess resistance with a crack-time range under stated assumptions; a policy summary in plain English and as JSON and regex for reuse in code; bulk results table with CSV export.
- **Advanced options:** NIST SP 800-63B mode that turns off composition rules and focuses on length and blocklists, with the reasoning shown.
- **Validation and edge cases:** Unicode passwords (Urdu, emoji) counted by code points and by bytes; leading and trailing spaces; very long input capped at 1,000 characters.
- **Presets and examples:** NIST-style, a typical bank portal, a university LMS, a Wi-Fi password.
- **Formula or method:** strength estimation with the `zxcvbn-ts` library loaded on demand; policy guidance as published in NIST SP 800-63B. Crack-time figures depend on stated guess rates and must be labelled as estimates.
- **Privacy note:** passwords are never saved; only the policy is saved in `localStorage`.

### 3.8 API response time tester (`/api-response-time-tester/`)

- **Default flow:** a public test URL is prefilled; pressing Run sends 10 GET requests and shows min, median, p90, max and a small chart.
- **Inputs and controls:** URL; method (GET, HEAD, POST); headers (key and value rows); body for POST; number of requests (1 to 50, default 10); delay between requests (0 to 5,000 ms); cache mode (`no-store` default); timeout per request (default 10 s).
- **Outputs:** a table per request (status, time, size where readable); summary statistics; a timeline chart; Resource Timing breakdown (DNS, connect, TLS, TTFB, download) when the server sends `Timing-Allow-Origin`; CSV export.
- **Advanced options:** compare two URLs side by side; import a cURL command (hand-off from codeconvert).
- **Validation and edge cases:** CORS blocks: the page explains that the browser hid the response, that the time is still measured but status is unknown, and that the API must allow the origin; mixed content (http URL from an https page) is blocked by the browser and explained; private network URLs (`localhost`, `192.168.x.x`) work only for the user's own machine and are labelled; the tool refuses more than 50 requests per run so it cannot be used to flood a server.
- **Presets and examples:** a public JSON placeholder API, the user's own staging URL.
- **Formula or method:** `performance.now()` around `fetch`, plus the Resource Timing API (W3C specification). Results reflect the user's own connection, which the page states clearly.
- **Privacy note:** requests go from the user's browser directly to the URL they typed; nothing passes through this site. Headers are not saved unless the user ticks "Remember headers", and the Authorization header is never saved.

### 3.9 Mock JSON API from schema (`/mock-json-api-from-schema/`)

- **Default flow:** a JSON Schema for a "user" object produces 10 realistic records, shown as a paginated API response.
- **Inputs and controls:** schema input (JSON Schema draft 2020-12, or a TypeScript interface, or a sample JSON object to infer from); count (1 to 1,000); seed (for repeatable output); locale for names and addresses (English default, Pakistan, Gulf); response wrapper (bare array, `{ data, meta }`, `{ items, next_cursor }`).
- **Outputs:** generated JSON, copy and download; a "fake endpoint" snippet: an MSW handler, a `json-server` `db.json`, or a Next.js route handler file for the user's own project.
- **Advanced options:** respect `format` (email, uri, date-time, uuid), `enum`, `minimum`/`maximum`, `pattern` (simple patterns only), `minItems`/`maxItems`; relations by ID between two schemas.
- **Validation and edge cases:** unsupported keywords are listed; circular `$ref`s stop at depth 3; `pattern` that cannot be sampled gets a warning; output over 5 MB asks for confirmation.
- **Presets and examples:** user, product with PKR price, order with items, blog post.
- **Formula or method:** schema walking with seeded random generation shared with tool 19's data sets.
- **Note:** the site cannot host a live endpoint; the page says so and offers the snippets instead.

### 3.10 Developer timezone meeting planner (`/developer-timezone-meeting-planner/`) - Finished

Existing features:

**Input**

- Date, time and base time zone (any IANA zone, defaulting to the user's own), plus a 15-minute scrub slider.
- Add cities by city name, IANA zone, abbreviation or offset (Lahore, Mumbai, NYC, PST, GMT+5); combobox lists up to 10 matches; Enter adds the first, Escape closes; ambiguous abbreviations such as PST show both meanings.
- Starts with Karachi, Dubai, London and New York; Restore default cities appears if the list is emptied; Set to Now.
- Meeting title and duration (15 to 480 minutes) for calendar export.

**Per-city table**

- Editable label, converted date and time with a day-shift marker (+1d, -1d), abbreviation and UTC offset, DST badge (DST active, Standard time, No DST) with the next change date.
- Optional live clock with seconds.
- Per-city working hours and weekend pattern (Sat-Sun, Fri-Sat for the Gulf, or Fri only), defaulted from the zone.
- Reorder with buttons or drag and drop; remove.
- DST gaps are adjusted and flagged; repeated hours show the earlier occurrence with a notice.

**Planner**

- Best meeting hours: top 3 base-zone hours scored by cities in working hours (+10), edge hours (+3), night (-6) and weekend days (-8), with who is in work hours and a Select button.
- 24-hour grid for the date: each base-zone hour with every city's local time, marked work, edge (07-09 and 17-22), weekend or night, a star where everyone is in work hours, and an arrow on the selected hour; download as `meeting-planner.csv`.
- 12-hour or 24-hour clock toggle.

**Output and sharing:** copy meeting link (date, time, zone, cities, title and duration in the URL); copy a text summary; download an `.ics` event or open a prefilled Google Calendar event.

**Storage:** city list, work hours, 12-hour and live clock settings in `localStorage` (`dt-tz-participants-v2`, `dt-tz-use12h`, `dt-tz-live`). Conversions use the browser's time zone database.

**Tests:** `lib/datetools/dates.test.ts`.

**Upgrades:**

1. Public holidays per city from the existing `lib/datetools/holidays.ts` data, marking holiday rows in the grid; each holiday list dated and sourced, with Pakistan's Eid dates flagged as moon-sighting dependent.
2. Multi-day view (5 working days) to find the best slot in a week, not only one date.
3. Ramadan working hours preset for Pakistan and Gulf cities (shorter days), with dates from the existing `hijri.ts` module labelled as estimates.
4. "Fairness" rotation: suggest alternating slots across recurring meetings so the same city is not always on the late shift.
5. Outlook calendar link alongside Google Calendar and `.ics`.
6. Screen-reader table mode for the 24-hour grid with row headers for each hour.

### 3.11 JSON diff checker (`/json-diff-checker/`)

- **Default flow:** two versions of an API response are loaded; the diff shows 3 changed values, 1 added key and 1 removed key, in a tree and side-by-side.
- **Inputs and controls:** left and right JSON (paste or file up to 20 MB); ignore key order (on); ignore array order (off; when on, match arrays of objects by a chosen key such as `id`); ignore paths (list such as `$.meta.requestId`, `$..updatedAt`); number tolerance (0 default, e.g. 0.01 for prices); view (tree, side-by-side text, unified).
- **Outputs:** change list with JSON paths, colour and icon coded (added, removed, changed, type changed); counts; export as JSON Patch (RFC 6902), Markdown summary or CSV.
- **Advanced options:** apply the patch to the left side to confirm it reproduces the right side.
- **Validation and edge cases:** invalid JSON on either side with line and column; very deep nesting; large arrays diffed in a worker with progress; `null` versus missing key distinguished; numbers that differ only in representation (`1.0` and `1`) treated as equal by default with a toggle.
- **Presets and examples:** API response before and after a deploy, two `package.json` files, two translation files (`en.json` and `ur.json`) to find missing keys.
- **Formula or method:** structural tree diff; JSON Patch output per RFC 6902; JSON Pointer per RFC 6901.
- **Note:** jsonbench has a JSON Diff tool focused on data work; this one is tuned for API regression checks and translation key gaps, and links across.

### 3.12 Duplicate line remover (`/duplicate-line-remover/`) - Finished

Existing features:

**Input**

- Paste, type, open a text file (txt, md, csv, tsv, json, log, html, xml; up to 50 MB) or insert a sample. Paste button, Undo (20 steps) and Clear.
- Live character and line counts; text kept in `localStorage` (`tidytext.text`, up to 200,000 characters) and shared with the other text tools.
- Options are kept in the page URL, so a link reopens the same operation and settings.

**Operations (ten tabs)**

- Sort: A to Z, Z to A, natural (file2 before file10), natural descending, shortest first, longest first or reverse; case-sensitive switch and collation (browser default, Urdu, Arabic, Turkish, German, Swedish, Spanish, French).
- Sort by column: column number, delimiter (comma, semicolon, pipe or `\t`, quoted fields respected), numeric sort, descending, collation.
- Remove duplicates: keep first or last copy, case-sensitive, ignore surrounding spaces, drop empty lines first, or show only duplicates with counts.
- Shuffle and sample: secure shuffle, shuffle again, or a random sample of N lines.
- Number lines: start value, separator, padding with spaces, zeros or none.
- Filter lines: keep or remove lines containing text, case-sensitive option.
- Prefix, suffix and trim: add text to the start or end, or remove the first or last N characters.
- Quote and join: wrap in single, double or no quotes and join with a separator (for an SQL `IN` list); empty lines skipped.
- Split into lines at a delimiter, with `\n` and `\t` understood.
- Compare two lists: intersection, only in A, only in B, union, or in one but not both; case-sensitive option.

**Output:** live result with before and after line counts and a change summary; Copy, Download `.txt`, Use output as input. Original line endings preserved. Inputs over 300,000 characters run in a Web Worker with Cancel.

**Tests:** `lib/textnook/lines.test.ts`, `tasks.test.ts`, `params.test.ts` and others.

**Upgrades:**

1. A "Recipe" chain: record a sequence (trim, remove empties, dedupe, sort) and replay it with one click, saved in `localStorage`.
2. Fuzzy duplicate detection (ignore punctuation and diacritics, so "Muhammad Ali" and "Muhammad  Ali." match) with a preview of grouped near-duplicates.
3. Show removed lines in a collapsible panel with their original line numbers.
4. Diff view between input and output for the last operation.
5. Keyboard shortcuts for the ten tabs (Alt+1 to Alt+0).

### 3.13 Find and replace in bulk text (`/find-and-replace-in-bulk-text/`) - Finished

Existing features:

**Input:** paste, type or open a text file (same types and 50 MB limit), sample, paste button, Undo (20 steps), Clear; text shared through `tidytext.text`.

**Rules**

- Any number of rules run in order, each on the previous result; reorder, remove, add, reset; switch a rule off without deleting it.
- Plain text mode: match case, whole word (Unicode-aware), replace first match only.
- Regex mode: flags g, i, m, s and u, capture groups, named groups, replacement tokens `$1`, `$<name>`, `$&` and dollar escapes; `\n`, `\r` and `\t` in the replacement become real characters.
- Keep the case of each match (cat to dog turns Cat into Dog) and Extract only (matches one per line).
- 12 presets: Remove URLs, Remove emails, Extract emails, Extract URLs, Extract phone numbers, Pakistani mobile numbers (`03xx-xxxxxxx` and `+92` formats), Remove HTML tags, Remove `[1]` citation markers, Remove timestamps, Double space to single, Line breaks to spaces, Straight to curly quotes.
- Recipes: name, save, load, delete; export to `recipes.json` and import (invalid entries skipped). Persisted in `tidytext.rules` and `tidytext.recipes`.

**Live matches panel:** highlights matches (off above 200,000 characters), total and per-step counts, a table of the first 200 matches with line, column and groups, up to 10,000 listed with a truncation note, and a CSV export of matches.

**Output and safety:** live result with counts; Copy, Download `.txt`, Use output as input. Regex rules run in a Web Worker with a 2-second timeout; slow patterns are stopped with a message and Cancel; invalid patterns show the engine error for that rule.

**Tests:** `lib/textnook/regex.test.ts`.

**Upgrades:**

1. Regex explainer: hover any token in a pattern to see what it matches, in plain words.
2. Multi-file mode: open several text files, run the rules on all, download a ZIP (built in a worker).
3. Preview diff before applying, with per-match accept or skip.
4. More Pakistan presets: CNIC format `12345-1234567-1`, landline numbers with city codes (042 Lahore, 021 Karachi, 051 Islamabad), IBAN `PK` format detection.
5. Share a recipe by URL (rules only, never the text).

### 3.14 Phone number list formatter (`/phone-number-list-formatter/`)

- **Default flow:** a messy list (`0300-1234567`, `+92 321 7654321`, `923331112222`, `0423 5761234`, duplicates and blank lines) is cleaned to unique E.164 numbers `+923001234567` with a summary: valid mobiles, landlines, invalid, duplicates removed.
- **Inputs and controls:** text input (any separators: lines, commas, semicolons, spaces, a CSV column); default country (Pakistan default; Saudi Arabia, UAE, UK, US, India and others available); output format (E.164 `+923001234567`, international `+92 300 1234567`, national `0300 1234567`, WhatsApp link `https://wa.me/923001234567`, digits only); dedupe (on); keep invalid lines in a separate list (on); sort (none, ascending).
- **Outputs:** formatted list; a table with original, formatted, type (mobile, landline, unknown), carrier prefix range where determinable, and status; counts; copy, download `.txt`, `.csv` or `.vcf` (vCard 3.0 with placeholder names).
- **Advanced options:** extract numbers from free text (chat exports, emails); keep the name before the number in "Name - number" lines and carry it into the CSV and vCard.
- **Validation and edge cases:** numbers with a leading `0092`; numbers with the trunk 0 after the country code (`+920300...`); too short or too long; landline versus mobile for Pakistan (mobile prefixes `03xx`); mixed countries in one list; Arabic-Indic and Eastern Arabic-Indic digits (Urdu text uses ۰۱۲۳...) converted to Latin digits.
- **Presets and examples:** a WhatsApp group export, an event sign-up sheet from Karachi, a Gulf contact list with UAE and Saudi numbers.
- **Formula or method:** parsing and validation with `libphonenumber-js` (metadata from Google's libphonenumber), loaded on demand. Note the metadata version and date on the page; numbering plans change and the PTA numbering plan should be checked for Pakistan.
- **Privacy note:** the list stays in the browser; it is saved in `tidytext.text` only up to 200,000 characters, like the other text tools, and can be cleared with Reset.

### 3.15 Email list extractor and cleaner (`/email-list-extractor-and-cleaner/`)

- **Default flow:** a pasted block of text (email signatures, a CSV column, a chat export) produces a clean, lowercased, deduplicated list with a summary: found, valid syntax, duplicates removed, role addresses, disposable domains.
- **Inputs and controls:** text input or file; lowercase (on); dedupe (on); Gmail normalisation (remove dots and `+tags` for `gmail.com` only, off by default with an explanation); remove role addresses (`info@`, `admin@`, `noreply@`; off); flag disposable domains (on); domain filter (include or exclude a list); typo suggestions (`gmial.com` to `gmail.com`, `yahoo.co` to `yahoo.com`; on, never auto-applied).
- **Outputs:** clean list; table of original, cleaned, flags; group-by-domain counts; copy, download `.txt` or `.csv` (with a `name` column when "Name <email>" was found).
- **Advanced options:** output as `Name <email>` lines for mail clients; split into chunks of N for tools with send limits.
- **Validation and edge cases:** emails inside angle brackets and `mailto:` links; trailing punctuation from sentences; internationalised domains (IDN) shown in Unicode and punycode; quoted local parts; obfuscated forms (`name [at] domain [dot] com`) detected only when "Decode obfuscated" is on.
- **Presets and examples:** a pasted conference attendee list, a CRM export with mixed case, a set of email signatures.
- **Formula or method:** a practical syntax check based on the HTML living standard `type=email` rule, not full RFC 5322; the page explains that syntax validity does not prove an inbox exists, and no mailbox check is made (that would need a server). The disposable domain list is a dated data file with its source noted.
- **Privacy note:** as for text tools; no address is sent anywhere.

### 3.16 Regex generator from examples (`/regex-generator-from-examples/`)

- **Default flow:** three example strings (`INV-2024-0012`, `INV-2025-0310`, `INV-2023-1001`) and two counter-examples (`INV-24-12`, `inv-2024-0012`) produce `^INV-\d{4}-\d{4}$`, with every example marked as matched or not.
- **Inputs and controls:** "should match" list; "should not match" list; options: anchor to whole string (on) or find within text; prefer character classes (`\d`, `[A-Z]`) versus literal; case-insensitive; flavour (JavaScript default, Python, PCRE, .NET, Go RE2, where syntax differs).
- **Outputs:** the regex with copy; a token-by-token explanation; a test table showing each example and the result; code snippets for JavaScript, Python and PHP; "Send to Find and replace" button.
- **Advanced options:** generalisation slider (strict to loose) with the regex updating; lock a part of the example as literal by selecting it.
- **Validation and edge cases:** contradictory examples (same string in both lists); no common structure found (the tool says so and suggests a simpler alternation); Unicode text (Urdu, Arabic) uses `\p{L}` with the `u` flag; catastrophic patterns avoided by never emitting nested quantifiers.
- **Presets and examples:** Pakistani mobile numbers, CNIC, invoice codes, postcodes, dates `DD/MM/YYYY`.
- **Formula or method:** align examples into segments by character class, merge runs into quantified classes, then verify against all examples. Runs locally; no AI service.

### 3.17 UUID/ULID/NanoID generator (`/uuid-ulid-nanoid-generator/`) - Finished

Existing features:

- **Types:** UUID v4 (random), UUID v7 (time-ordered), ULID, NanoID.
- **Count:** 1 to 10,000 per batch. UUIDs in lowercase or UPPERCASE.
- **NanoID:** length 1 to 1024 (default 21) and a custom alphabet of 2 to 256 distinct characters (default standard alphabet; duplicates removed).
- **Method:** randomness from `crypto.getRandomValues` (`crypto.randomUUID` for v4). UUID v7 per RFC 9562 with a 48-bit Unix millisecond timestamp and a 12-bit counter (section 6.2 method 1), so a batch sorts in creation order even within one millisecond. ULID: 10 Crockford Base32 time characters plus 16 random; the random part increments within a millisecond. NanoID uses rejection sampling with a bit mask, so there is no modulo bias.
- **Output:** list with count, Copy all, Download `.txt` named by type (for example `uuid7-ids.txt`). Errors for a bad alphabet size or length.
- **Privacy:** generated in the browser; nothing sent or stored.

**Upgrades:**

1. Decode mode: paste a UUID v7 or ULID to read its timestamp as a date, and detect the version and variant of any UUID.
2. Add UUID v1-style and v5/v3 (name-based, with namespace and name inputs) using test vectors from RFC 9562.
3. Output formats: JSON array, SQL `INSERT` values, CSV column, with or without hyphens or braces.
4. Collision-probability note for NanoID length and alphabet (birthday bound), computed live.
5. Add unit tests for `lib/encodehash/ids.ts` (v7 ordering within one millisecond, ULID monotonic increment, NanoID alphabet edge cases).

### 3.18 SQL formatter with dialects (`/sql-formatter-with-dialects/`)

- **Default flow:** a one-line query with a join, a subquery and a `CASE` is formatted with uppercase keywords and 2-space indent for PostgreSQL.
- **Inputs and controls:** SQL input (up to 2 MB); dialect (Standard SQL, PostgreSQL, MySQL, MariaDB, SQL Server T-SQL, SQLite, Oracle PL/SQL, BigQuery, Snowflake); keyword case (upper, lower, preserve); indent (2, 4, tab); comma position (trailing or leading); lines between queries (1 or 2); minify toggle.
- **Outputs:** formatted SQL with syntax highlighting; copy; download `.sql`; a short list of anything the formatter left as-is.
- **Advanced options:** align `AS` aliases; keep comments (always on); expression width before wrapping (40 to 120 characters).
- **Validation and edge cases:** dialect-specific syntax (`$1` and `::` casts in PostgreSQL, backticks in MySQL, `[brackets]` and `GO` in SQL Server, `DECLARE` blocks in PL/SQL); unterminated strings; very long `IN (...)` lists; template placeholders (`{{ var }}`, `:name`, `?`) kept intact.
- **Presets and examples:** reporting query with joins, a migration with `CREATE TABLE`, a stored procedure.
- **Formula or method:** the `sql-formatter` library loaded on demand, with its dialect list verified at the pinned version.

### 3.19 Fake data with local formats (`/fake-data-with-local-formats/`)

- **Default flow:** 20 rows of Pakistani test data are generated: full name, gender, city, a CNIC-format number, a `+92` mobile in the format of a real network prefix, email, address with a real city and a made-up street, date of birth.
- **Inputs and controls:** locale set (Pakistan default; Gulf Arabic; India; UK; US); field picker with order (name, first name, last name, Urdu-script name, father's name, gender, CNIC-format number, mobile, landline, email, city, province, postal code, address, company, job title, date of birth, IBAN-format string, amount in PKR, UUID); row count (1 to 10,000); seed (repeatable output); output format (JSON, CSV, SQL INSERT, TypeScript array).
- **Outputs:** preview table of the first 50 rows; copy, download.
- **Advanced options:** per-field rules (age range 18 to 65, amount range, date range); null rate per field (0 to 50 percent) for testing optional fields; Urdu script names alongside Roman Urdu.
- **Validation and edge cases:** CNIC-format numbers follow the 5-7-1 digit layout but use a prefix block reserved here for test data and are labelled "for testing, not real"; generated mobile numbers use valid network prefixes but the page warns they may belong to real people and must never be dialled or messaged; IBAN-format strings have a correct check digit structure but the page says they are not real accounts; duplicate emails prevented within a batch.
- **Presets and examples:** user table for a Lahore e-commerce test, school students list, employee list for an HR app demo.
- **Formula or method:** hand-curated name lists (common Pakistani first and last names in Roman and Urdu script, Arabic names for the Gulf set) stored in `lib/fake/` with sources noted; formats checked against NADRA's published CNIC layout and the PTA numbering plan, to be verified before launch. Seeded PRNG for repeatability.
- **Privacy note:** nothing is uploaded; only the field selection and options are saved.

### Build order

Highest search demand and lowest effort first:

1. SQL formatter with dialects (library does most of the work).
2. Phone number list formatter and Email list extractor (reuse the textnook workspace; strong Pakistan demand).
3. Bcrypt hash tester and Base64 image preview (small, high intent).
4. Git command from plain English (home tool; the intent library is the main effort).
5. JSON diff checker.
6. Fake data with local formats, then Mock JSON API from schema (shared generators).
7. Regex generator from examples.
8. Password policy tester, Environment variable doc generator, API response time tester.

## 4. UI and UX

**Home page.** The home tool, Git command from plain English, sits at the top as one wide input with the answer card under it. Below, the 19 tools are grouped in four named groups:

- **Text cleanup:** Duplicate line remover, Find and replace, Phone number list formatter, Email list extractor and cleaner, Regex generator from examples.
- **Tokens, hashes and IDs:** JWT decoder, Bcrypt hash tester, Password policy tester, UUID/ULID/NanoID generator, Base64 image preview.
- **APIs and data:** JSON diff checker, SQL formatter, Mock JSON API from schema, Fake data with local formats, API response time tester.
- **Team and workflow:** Git command from plain English, Environment variable doc generator, Developer timezone meeting planner, Color contrast checker.

Each group is a list of rows (name, one-line job, keyboard shortcut to open it), not a card grid, matching the sidebar archetype.

**Tool page anatomy.** On desktop (1024 px and wider): a fixed left sidebar listing all tools by group with a filter box; the main column with breadcrumb, H1, a one-line intro, then the tool; the sponsor list as a sticky right column beside the tool; below the tool, "How to use", the explainer (method, limits, sources), FAQ and related tools. The tool always starts within the first screen.

**States.**

- **Empty:** every tool opens with a realistic example (an expired JWT, a messy phone list, a one-line SQL query) and a "Clear example" link. After Clear, a one-line hint shows the accepted input.
- **Loading:** library chunks (sql-formatter, bcryptjs, libphonenumber-js, zxcvbn-ts) show "Loading the phone number rules (about 80 KB)" with the size from the build. Long jobs (bcrypt cost 14, 1 million lines) show progress and Cancel.
- **Errors:** human and located: "This token has 2 parts. A JWT has 3, separated by dots." "Line 3: `03001234` is too short for a Pakistani mobile number (needs 11 digits starting 03)."
- **Success:** a summary line in the electric yellow highlight ("2,841 numbers, 312 duplicates removed, 17 invalid") and the next action (Download CSV, Send to Find and replace).

**Mobile at 360 px.** The sidebar collapses into a "Tools" button at the top that opens a full-height drawer with the filter focused. Inputs and outputs stack; Copy and Download sit in a sticky bottom bar. The timezone grid scrolls horizontally with the hour column pinned. Tap targets are at least 44 px.

**Keyboard and screen readers (WCAG 2.2 AA).** `/` focuses the sidebar filter; `g` then a letter opens a tool (shown in the sidebar); Ctrl/Cmd+Enter runs; Ctrl/Cmd+Shift+C copies the result. Results are announced through polite live regions; tables have captions and scoped headers; the sidebar is a `nav` with `aria-current="page"`. Focus rings are 3 px electric yellow with a 1 px graphite inner ring so they pass 3:1 on both themes.

**Autosave and reset.** Inputs and options autosave per section 3 rules; secrets never do. Each tool has Reset (clears its keys), and a "Clear all saved data" button sits on the cookie policy page and in the footer settings.

**Undo.** Text tools keep 20 undo steps (existing). Other tools undo Clear and Reset once through a toast.

**Sharable URLs.** Contrast checker (`?fg=&bg=`), meeting planner (full state), duplicate line remover (operation and options) already support it. Add it to SQL formatter (options only), regex generator (examples are not shared by default; a checkbox allows it), and fake data (field set and seed).

**Print.** The meeting planner prints the city table and 24-hour grid on one A4 landscape page; the contrast checker prints the result table. Other tools hide chrome and print the output only.

**Performance budget.** Under 150 KB gzip JS per tool route; libraries load on demand. LCP under 2.5 s on 4G, CLS under 0.1 (reserve height for the sponsor list and result cards), INP under 200 ms (text work over 300,000 characters goes to the worker, as now).

## 5. Visual identity

**Theme name: "Graphite Multitool".** The mood is a well-used pocket tool: slate graphite with electric yellow, matte and serious, with yellow used like a highlighter on the one thing that matters (the active tool, the result count, the focus ring). Nothing glossy, nothing pastel.

**Fonts.** Exactly two families.

| Role | Family | Weights |
|---|---|---|
| Headings, sidebar group labels, result numbers | Unbounded | 500, 700 |
| Body, labels, buttons, tables | PT Sans | 400, 700 |

Code and token text use the system monospace stack, not a third web font. Unbounded is wide, so headings are set at modest sizes (H1 32 px desktop, 24 px mobile) with letter-spacing -0.01em.

```ts
// app/layout.tsx
import { Unbounded, PT_Sans } from "next/font/google";

const heading = Unbounded({
  subsets: ["latin", "latin-ext", "cyrillic"], // also cyrillic-ext, vietnamese
  weight: ["500", "700"],
  variable: "--font-display",
  display: "swap",
  preload: true,
});

const body = PT_Sans({
  subsets: ["latin", "latin-ext", "cyrillic"], // also cyrillic-ext; only 400 and 700 exist
  weight: ["400", "700"],
  variable: "--font-body",
  display: "swap",
  preload: false,
});
```

Both families have Cyrillic, so `ru` keeps Unbounded headings.

**Colour tokens.**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--tk-brand` | `#64748B` | `#64748B` | Slate: primary buttons, sidebar active background, header bar |
| `--tk-brand-ink` | `#FFFFFF` | `#FFFFFF` | Text on brand fills |
| `--tk-accent-2` | `#7A5A00` | `#FDE047` | Yellow family: in light mode a deep gold for text and icons, in dark mode electric yellow |
| `--tk-highlight` | `#FACC15` | `#FDE047` | Electric yellow fill for the caret marker, success counts and focus ring, always with `--tk-ink-on-highlight` `#16181D` on top |
| `--tk-bg` | `#F3F4F6` | `#121418` | Page background |
| `--tk-surface` | `#FFFFFF` | `#1B1E24` | Tool panels, sidebar |
| `--tk-ink` | `#16181D` | `#E7E9EE` | Body text |
| `--tk-muted` | `#575F6B` | `#9AA3AF` | Help text, counts |
| `--tk-border` | `#D5D9E0` | `#2C313A` | Panel borders, table rules |
| `--tk-success` | `#1E7B45` | `#5BD48A` | Valid, verified, match |
| `--tk-warning` | `#B45309` | `#FDBA74` | Expiring soon, truncated |
| `--tk-danger` | `#B42318` | `#FF8A80` | Expired, invalid, no match |

Measured with `node scripts/contrast.mjs`:

| Pair | Light | Dark |
|---|---|---|
| ink on bg | 16.14:1 | 15.18:1 |
| muted on bg | 5.86:1 | 7.23:1 |
| muted on surface | 6.45:1 | 6.54:1 |
| accent-2 on bg | 5.80:1 | 13.99:1 |
| accent-2 on surface | 6.38:1 | 12.66:1 |
| brand-ink on brand | 4.76:1 | 4.76:1 |
| ink on highlight | 11.60:1 (`#16181D` on `#FACC15`) | 13.47:1 (`#16181D` on `#FDE047`) |
| success / warning / danger on surface | 5.28 / 5.02 / 6.57:1 | 8.93 / 9.90 / 7.31:1 |

Electric yellow is never used as text on white; in light mode it is only a fill with graphite ink on top. Slate `#64748B` on the dark background measures 3.87:1, so in dark mode it is used for fills and borders only, never as text.

**Layout: sidebar.** The registry archetype is "sidebar", applied concretely:

- **Header:** a slim 56 px slate bar. Logo mark and the wordmark "devutils" in Unbounded 700 at the start; a command search (`Ctrl/Cmd+K`) in the middle that searches tools and their FAQ; the language switcher at the end as a two-letter code button opening a list of languages in their own scripts. No mega menu: the sidebar is the menu.
- **Sidebar:** 264 px fixed, surface colour, four groups with Unbounded 500 labels in small caps size (12 px), tool rows in PT Sans 400 with the shortcut letter right-aligned. Collapsible to a 64 px icon rail.
- **Home structure:** the Git tool panel, then the four groups as row lists in two columns, then the latest two blog posts and the FAQ.
- **Tool page grid:** sidebar 264 px, main column fluid up to 880 px, sponsor column 280 px on screens 1280 px and wider (below that the sponsor list moves under the tool).
- **Panels:** 6 px corner radius (tight, tool-like), 1 px `--tk-border`, no shadows except the open command search (one shadow, `0 8px 24px rgb(22 24 29 / 0.18)`). Icons are 2 px stroke line icons on a 20 px grid with rounded joins, drawn to match the multitool logo.
- **Signature detail: the cursor blade.** The active tool in the sidebar is marked by a 4 px wide electric yellow block, like a text cursor, at the start edge of the row; when you move between tools it slides to the new row. The same yellow caret marks the current hour in the meeting planner grid, the active rule in Find and replace and the selected tab in the contrast checker. No other project uses a caret as its marker.
- **Motion:** the caret slides 160 ms ease-out between sidebar rows; result counts tick up over 300 ms; the command search fades in over 120 ms. With `prefers-reduced-motion: reduce`, the caret jumps, counts appear at once and fades are removed. The existing live clocks keep updating, since they are content, not decoration.

**How this differs from its sisters.** CSV Toolkit (csvbench) is a green data dashboard in Archivo and Roboto Mono. JSON & Data Converter (jsonbench) is a terminal-style console in lime on near-black with Martian Mono. Developer Code Converters (codeconvert) is a cyan split workbench with two equal panes in Syne. SEO Toolkit (seokit) is a magenta reference manual in Lexend. Developer and Text Utilities is the only one that navigates through a persistent left sidebar, uses a wide display face (Unbounded) and a neutral slate brand with yellow highlighter accents.

**Logo prompt.**

> A flat vector logo mark of a pocket multitool seen from the side, closed body in slate graphite #64748B, with one blade swung open at 45 degrees. The open blade is shaped like a text cursor (a tall I-beam) and coloured electric yellow #FACC15. Geometric construction on a 24-unit grid, uniform 2-unit stroke with rounded joins, flat fills, no gradients, no shadows, no text. Simple enough to read at 16 px, with the yellow cursor blade as the clear focal point.

**Negative prompt:** text, letters, brand names, realistic metal, chrome, gradient, glow, 3D, bevel, screws drawn in detail, Swiss flag, cross symbol, red, wrench, gear, hammer, photo, clutter, thin hairlines.

**Variants:**

- **Favicon:** only the yellow cursor blade crossing a slate rounded rectangle, 3-unit stroke, tested at 16 and 32 px.
- **Horizontal lockup:** mark plus "devutils" in Unbounded 700, the dot of the "i" replaced by nothing (plain text), 0.5x mark-width gap.
- **Dark mode:** body `#9AA3AF`, blade `#FDE047`, on `#121418`.

**Deliverables in `public/brand/`:** `logo.svg`, `logo-horizontal.svg`, `logo-dark.svg`, `favicon.ico` (16, 32, 48), `apple-touch-icon.png` (180x180), `og-default.png` (1200x630: slate bar, wordmark and a yellow caret).

## 6. Languages

English at the root and 10 more locales under prefixes: `es` Spanish, `pt` Portuguese, `fr` French, `de` German, `ru` Russian, `ar` Arabic, `ur` Urdu, `hi` Hindi, `id` Indonesian, `zh` Chinese (Simplified).

**Routing.**

- `app/[locale]/...` with `generateStaticParams`; English stays in `app/...` at the root.
- English slugs in every locale (`/ur/duplicate-line-remover/`).
- No automatic redirect by IP or browser language; a dismissible banner suggests a matching locale once (`devutils:locale-hint` in `localStorage`).

**Messages.**

- Typed JSON message files per locale in `messages/`, with the English file as the type source.
- Missing keys fall back to English and fail CI through a key-parity check.
- The git intent library has per-locale trigger phrases (for example Urdu and Roman Urdu phrases for the top 40 intents), but commands and flags are never translated.

**Formatting.**

- `Intl.NumberFormat` for counts, `Intl.DateTimeFormat` for JWT dates, meeting times and "last checked" dates, with `Intl.DateTimeFormat` time zone names in the locale.
- `ar`: Arabic-Indic or Latin digits as a user setting in the header; JWT, UUID, SQL and code always stay Latin.
- `ur`: lakh/crore grouping for PKR amounts in fake data (`12,50,000`), with a toggle to international grouping.
- `hi`: lakh grouping (`en-IN` style) for counts and amounts.

**RTL for `ar` and `ur`.**

- `dir="rtl"`; CSS logical properties; the sidebar moves to the right and the caret marker sits on the inline-start edge (right).
- Directional icons (Use output as input arrow, next and previous) are mirrored; the multitool logo is not.
- Code, tokens, hashes, regex, SQL, phone numbers and number inputs stay `dir="ltr"`; the meeting planner grid stays LTR in hour order with RTL labels.

**Fonts per script.** Two families per locale:

- `ar`: Noto Naskh Arabic for text and headings, PT Sans for Latin fragments.
- `ur`: Noto Nastaliq Urdu with line height 2.0 to 2.2, PT Sans for Latin fragments.
- `hi`: Noto Sans Devanagari, PT Sans for Latin fragments.
- `zh`: system stack (`"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif`), no web font.
- `ru`: Unbounded and PT Sans both cover Cyrillic, so no fallback is needed.

**Project table.**

| Tool | Localised beyond words |
|---|---|
| Phone number list formatter | Default country follows the locale where it maps (`ur` to Pakistan, `ar` to Saudi Arabia, `hi` to India, `id` to Indonesia, `pt` to Brazil); digit normalisation for Eastern Arabic-Indic digits |
| Fake data with local formats | Locale set defaults (Pakistan for `ur`, Gulf for `ar`, India for `hi`); name lists and address formats per set; currency per set |
| Developer timezone meeting planner | Default cities per locale (for `de`: Berlin, Karachi, London, New York); weekend patterns; 12 or 24-hour default per locale |
| Git command from plain English | Trigger phrases per locale and Roman Urdu synonyms |
| Duplicate line remover | Collation option defaults to the locale (Urdu, Arabic, German, Spanish, French already exist) |
| Password policy tester | Common-password list notes that local lists differ; the bundled list is English-heavy and the page says so |
| Email list extractor | Typo suggestions include common local providers where verified |

**Rollout order.**

| Order | Locale | Reason |
|---|---|---|
| 1 | `ur` | Text tools and phone and fake data tools are built for Pakistani users; Urdu demand is direct |
| 2 | `ar` | Gulf users for phone formatting and the Fri-Sat weekend planner |
| 3 | `hi` | Large audience for text cleanup and timezone tools |
| 4 | `es` | Large developer and office audience |
| 5 | `pt` | Brazil's developer and marketing audience |
| 6 | `id` | Fast-growing developer audience |
| 7 | `ru` | Fonts already cover Cyrillic, low effort |
| 8 | `de` | Accessibility (contrast checker) demand due to EU accessibility rules |
| 9 | `fr` | France and francophone Africa |
| 10 | `zh` | Requires the most review of developer terminology |

**SEO per locale.** Each locale has its own natively written title, description, H1, intro and FAQ (not literal translation; for example the Urdu duplicate line page talks about cleaning a WhatsApp contact list). Every page carries hreflang links for all 11 versions plus `x-default`, and each locale has its own sitemap listed in a sitemap index.

## 7. Technical SEO

- **Rendering:** static export; tool pages render H1, intro, steps, explainer, FAQ and JSON-LD as HTML at build time. Tools are client islands; the page still explains the tool with JavaScript off.
- **URLs:** `trailingSlash: true`, lowercase slugs, one self-referencing canonical per page and locale.
- **Robots and sitemap:** `app/robots.ts` allows all and lists the sitemap index. `sitemap.xml` includes only `ready: true` tools and content pages with real `lastModified` values from `site.config.ts` and hreflang alternates. Coming-soon tools are `noindex`, excluded from the sitemap and hidden from the sidebar (shown only in a "Coming soon" list on the home page without links).
- **Metadata:** Open Graph and Twitter `summary_large_image`. `scripts/fix-export.mjs` generates an OG image per tool: slate bar, tool name in Unbounded, and a yellow caret.
- **JSON-LD:**
  - Home: `WebSite` with a `SearchAction` for the command search, and `Organization` with the owner as founder `Person`.
  - Each tool: `WebApplication` (`applicationCategory: "DeveloperApplication"` for developer tools, `"UtilitiesApplication"` for text tools), `offers` at 0, `isAccessibleForFree`.
  - `BreadcrumbList` on every inner page.
  - `FAQPage` only where the FAQ is visible.
  - `HowTo` where numbered steps are shown.
- **Error pages:** `app/not-found.tsx` with the command search open and the six finished tools linked.
- **Performance:**
  - `next/font` with `display: "swap"`; only Unbounded 700 is preloaded.
  - Images in AVIF or WebP with dimensions; OG images PNG.
  - Workers (`clean.worker.ts` and new ones) and libraries (sql-formatter, bcryptjs, libphonenumber-js, zxcvbn-ts) loaded on demand.
- **Headers in `netlify.toml`:** immutable caching for `/_next/static/*` and `/brand/*`, revalidating HTML. Security headers: CSP with `default-src 'self'`, `script-src 'self' https://www.googletagmanager.com`, `connect-src 'self' https: https://www.google-analytics.com` (the API response time tester needs `https:` for user-typed URLs; document why), `img-src 'self' data: blob:`, `worker-src 'self' blob:`, `style-src 'self' 'unsafe-inline'`, `frame-ancestors 'none'`; `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` with camera, microphone and geolocation off.
- **Internal links:** related tools per page (from `related` in `site.config.ts`), group hubs on the home page, sister links through the shared catalog (codeconvert for cURL and types, jsonbench for JSON work, csvbench for CSV cleanup, seokit for meta tags).
- **Monitoring:** Search Console and Bing Webmaster verification files in `public/`; Lighthouse CI at 95+ in all four categories on home and three tool pages; a link checker in CI.

## 8. On-page SEO

Titles are 60 characters or fewer and descriptions 140 to 160; counts in brackets are measured.

### Home: Git command from plain English (`/`)

- **Intent:** find the right git command for a task described in words.
- **Keywords:** git command generator, how to undo last commit git, git cheat sheet, plain english to git, git command for.
- **Title (41):** Git Command from Plain English - devutils
- **Description (150):** Describe what you want in plain words and get the right git command, what each part does, how risky it is and how to undo it. Free, no AI, in browser.
- **H1:** Git Command from Plain English
- **Intro:** Type what you want to do, such as "undo my last commit but keep the changes", and get the exact git command with a risk level and the way back if it goes wrong.
- **How to use:** 1. Describe the task. 2. Fill in the branch or file if asked. 3. Say whether you already pushed. 4. Read the risk note and copy.
- **FAQ:** Does it use AI? How do I undo a commit I already pushed? What is the difference between reset and revert? Is force push ever safe? Which git version is this for?
- **Related:** Find and replace in bulk text, Environment variable doc generator, codeconvert cURL converter.

### Environment variable doc generator (`/environment-variable-doc-generator/`)

- **Intent:** document the variables in a project's `.env.example`.
- **Keywords:** env file documentation, env example generator, document environment variables, dotenv to markdown.
- **Title (40):** Environment Variable Docs from .env File
- **Description (152):** Turn a .env.example into a Markdown table or typed env.ts with Zod. Flags browser-exposed variables and masks secrets. Free and private in your browser.
- **H1:** Environment Variable Doc Generator
- **Intro:** Paste a `.env.example` and get a clear table of every variable, whether it is required, and which ones reach the browser.
- **How to use:** 1. Paste the file. 2. Choose the output. 3. Fill missing descriptions. 4. Copy into your README.
- **FAQ:** Will my secrets be shown? Which variables are exposed to the browser? Can it make a Zod env file? Is the file uploaded?
- **Related:** Git command from plain English, JWT decoder, JSON diff checker.

### Color contrast checker with fixes (`/color-contrast-checker-with-fixes/`)

- **Intent:** check two colours against WCAG and fix them.
- **Keywords:** contrast checker, wcag contrast checker, color contrast ratio, apca contrast, accessible color contrast, aa aaa contrast.
- **Title (46):** Color Contrast Checker with Fixes - WCAG, APCA
- **Description (148):** Check WCAG 2.2 AA and AAA colour contrast, see the APCA score and get the nearest passing colour as an automatic fix. Free and runs in your browser.
- **H1:** Color Contrast Checker with Fixes (WCAG AA, AAA and APCA)
- **Intro:** Enter two colours to get the exact WCAG 2.2 ratio, AA and AAA results and the nearest passing colour. Check palettes, text over images and focus indicators too.
- **How to use:** 1. Enter text and background colours. 2. Read the pass table. 3. Pick a target and press Suggest a fix. 4. Copy the new hex.
- **FAQ:** Why is 4.49 a fail? What is APCA and do I need it? What counts as large text? How is the fix colour chosen? Does it check images?
- **Related:** seokit Meta tag preview, Base64 image preview, Password policy tester.

### JWT decoder with expiry check (`/jwt-decoder-with-expiry-check/`)

- **Intent:** read a token and check whether it expired.
- **Keywords:** jwt decoder, jwt expiry check, decode jwt online, jwt exp checker, jwt builder, verify jwt hs256.
- **Title (44):** JWT Decoder with Expiry Check - Verify HS256
- **Description (150):** Decode JWT headers and payloads, check exp, iat and nbf as real dates, verify HS256/384/512 signatures and sign new tokens. Runs only in your browser.
- **H1:** JWT Decoder with Expiry Check and Token Builder
- **Intro:** Paste a JSON Web Token to read it, see whether and when it expires, and verify its HMAC signature with your secret. The token never leaves your browser.
- **How to use:** 1. Paste the token. 2. Read the status line. 3. Enter the secret to verify. 4. Use Build to sign a test token.
- **FAQ:** Is it safe to paste a production token here? Why does my exp look like year 50000? Can it verify RS256? Is a JWT encrypted?
- **Related:** UUID/ULID/NanoID generator, Bcrypt hash tester, Base64 image preview.

### Base64 image preview (`/base64-image-preview/`)

- **Intent:** see what a Base64 string contains, or encode an image.
- **Keywords:** base64 to image, base64 image decoder, image to base64, data uri viewer, base64 png preview.
- **Title (35):** Base64 to Image Preview and Encoder
- **Description (156):** Paste a Base64 string or data URI to preview the image with its real type, size and dimensions, or turn an image into Base64, CSS or HTML. Free and private.
- **H1:** Base64 Image Preview and Encoder
- **Intro:** Paste Base64 to see the image it holds and its real file type, or drop an image to get a data URI and ready-to-paste snippets.
- **How to use:** 1. Paste Base64 or drop an image. 2. Check the detected type. 3. Choose a snippet. 4. Copy or download.
- **FAQ:** Why is Base64 bigger than the file? Is an SVG data URI better as Base64 or URL-encoded? Can a Base64 image be unsafe? Is my image uploaded?
- **Related:** JWT decoder, Color contrast checker, imgshrink image compressor.

### Bcrypt hash tester (`/bcrypt-hash-tester/`)

- **Intent:** create or check a bcrypt hash.
- **Keywords:** bcrypt generator, bcrypt hash checker, bcrypt verify online, bcrypt cost factor, laravel bcrypt hash.
- **Title (33):** Bcrypt Hash Generator and Checker
- **Description (154):** Hash a password with bcrypt at any cost, or check a password against a $2a, $2b or $2y hash. Shows salt, cost and timing. Nothing is sent or stored. Free.
- **H1:** Bcrypt Hash Generator and Checker
- **Intro:** Generate a bcrypt hash at the cost you choose, or check whether a password matches a hash from your database, with timing on your own device.
- **How to use:** 1. Pick Hash or Verify. 2. Enter the password. 3. Set the cost or paste the hash. 4. Read the result.
- **FAQ:** What cost should I use? Why does bcrypt ignore characters after 72 bytes? What is the difference between $2a, $2b and $2y? Is my password stored?
- **Related:** Password policy tester, JWT decoder, UUID/ULID/NanoID generator.

### Password policy tester (`/password-policy-tester/`)

- **Intent:** check passwords against a policy, or design a policy.
- **Keywords:** password policy checker, password strength tester, password rules generator, nist password guidelines.
- **Title (41):** Password Policy Tester and Strength Check
- **Description (155):** Build a password policy and test passwords against it, with NIST-style rules, a strength estimate and regex output for your code. Nothing is sent or saved.
- **H1:** Password Policy Tester
- **Intro:** Set your rules, type a password and see which rules pass and how hard it would be to guess, then copy the policy as JSON or regex.
- **How to use:** 1. Pick a preset or build rules. 2. Type a password. 3. Read the checklist. 4. Copy the policy.
- **FAQ:** Are symbol rules still recommended? How long should a password be? How is strength estimated? Is the password saved?
- **Related:** Bcrypt hash tester, JWT decoder, Find and replace in bulk text.

### API response time tester (`/api-response-time-tester/`)

- **Intent:** measure how fast an endpoint responds from here.
- **Keywords:** api response time test, api latency checker, check api speed online, endpoint response time.
- **Title (37):** API Response Time Tester from Browser
- **Description (154):** Send up to 50 requests to an API from your own browser and see min, median, p90 and max times with a timing breakdown. CORS limits explained. Free to use.
- **H1:** API Response Time Tester
- **Intro:** Enter a URL and run a batch of requests from your own connection to see how quickly the API answers and how much the times vary.
- **How to use:** 1. Enter the URL and method. 2. Add headers if needed. 3. Set the number of runs. 4. Read the summary and export CSV.
- **FAQ:** Why do I see a CORS error? Why is the first request slower? Are my headers saved? Does the request go through your server?
- **Related:** JWT decoder, Mock JSON API from schema, codeconvert cURL converter.

### Mock JSON API from schema (`/mock-json-api-from-schema/`)

- **Intent:** get realistic fake API responses for a frontend.
- **Keywords:** mock json api, json schema faker, mock api response generator, fake json data from schema.
- **Title (37):** Mock JSON API Data from a JSON Schema
- **Description (153):** Generate realistic mock API responses from a JSON Schema, TypeScript type or sample, with seeds and Pakistani data sets. Export MSW or json-server files.
- **H1:** Mock JSON API from Schema
- **Intro:** Paste a schema or a sample object and get realistic fake records wrapped the way your API returns them, plus mock handler files.
- **How to use:** 1. Paste a schema or sample. 2. Set count and seed. 3. Pick a wrapper. 4. Copy the data or the handler file.
- **FAQ:** Can I get a live URL? Which schema keywords work? Can I repeat the same data? Can it make Urdu names?
- **Related:** Fake data with local formats, JSON diff checker, jsonbench schema tools.

### Developer timezone meeting planner (`/developer-timezone-meeting-planner/`)

- **Intent:** convert times and find a meeting slot across cities.
- **Keywords:** time zone converter, meeting planner, world clock, pakistan time to uk time, est to pkt converter, daylight saving time.
- **Title (39):** Time Zone Converter and Meeting Planner
- **Description (154):** Convert times between world time zones with daylight saving, compare cities side by side and find the best meeting hours. Export to calendar. Free to use.
- **H1:** Time Zone Converter and Meeting Planner
- **Intro:** Add cities, see the same moment in each, and let the planner find hours when everyone is at work, with Gulf weekends and DST handled.
- **How to use:** 1. Set the date and base city. 2. Add cities. 3. Check the best hours. 4. Copy the link or add to calendar.
- **FAQ:** Does Pakistan use daylight saving time? Why is London 4 or 5 hours behind Karachi? How are Gulf weekends handled? What happens at a DST change?
- **Related:** UUID/ULID/NanoID generator, Git command from plain English, tripkit travel tools.

### JSON diff checker (`/json-diff-checker/`)

- **Intent:** find what changed between two JSON documents.
- **Keywords:** json diff, compare json online, json compare tool, json difference checker, json patch generator.
- **Title (36):** JSON Diff Checker - Compare Two JSON
- **Description (159):** Compare two JSON documents and see added, removed and changed values by path. Ignore key order, array order or fields like timestamps. Export JSON Patch. Free.
- **H1:** JSON Diff Checker
- **Intro:** Paste two JSON documents to see every difference by path, ignoring key order and noisy fields if you choose.
- **How to use:** 1. Paste both sides. 2. Choose what to ignore. 3. Read the change list. 4. Export as JSON Patch or Markdown.
- **FAQ:** Can it ignore array order? How do I skip fields like updatedAt? What is JSON Patch? Can I compare translation files?
- **Related:** Mock JSON API from schema, SQL formatter, jsonbench JSON Diff.

### Duplicate line remover (`/duplicate-line-remover/`)

- **Intent:** clean and sort a list.
- **Keywords:** remove duplicate lines, sort lines alphabetically, natural sort, shuffle lines, compare two lists, text cleaner.
- **Title (40):** Remove Duplicate Lines, Sort and Shuffle
- **Description (157):** Sort lines alphabetically or naturally, remove duplicate lines, shuffle, number, filter and compare lists. Handles a million lines privately in your browser.
- **H1:** Remove Duplicate Lines, Sort and Shuffle Lines
- **Intro:** Sort A to Z or naturally, remove duplicates, shuffle, number, filter or compare two lists. Big lists are processed in your browser.
- **How to use:** 1. Paste or open your list. 2. Pick an operation tab. 3. Set options. 4. Copy, download or chain the result.
- **FAQ:** What is natural sort? Can it keep the last duplicate instead of the first? How do I make an SQL IN list? How big a list can it handle?
- **Related:** Find and replace in bulk text, Email list extractor, Phone number list formatter.

### Find and replace in bulk text (`/find-and-replace-in-bulk-text/`)

- **Intent:** replace or extract text with patterns.
- **Keywords:** find and replace text online, regex replace online, remove urls from text, extract emails from text, regex tester, text cleaner.
- **Title (36):** Find and Replace Text Online (Regex)
- **Description (158):** Find and replace text online with plain text or regular expressions, capture groups and saved recipes. Remove URLs, emails or HTML tags. Runs in your browser.
- **H1:** Find and Replace Text Online (Regex Supported)
- **Intro:** Search and replace with plain text or regex, see matches live, run several rules in order and save them as recipes.
- **How to use:** 1. Paste text. 2. Add a rule or choose a preset. 3. Check the matches panel. 4. Copy or download.
- **FAQ:** How do I use capture groups? Can I run several replacements at once? Why did my pattern time out? How do I extract Pakistani mobile numbers?
- **Related:** Duplicate line remover, Regex generator from examples, Email list extractor.

### Phone number list formatter (`/phone-number-list-formatter/`)

- **Intent:** clean a list of phone numbers into one format.
- **Keywords:** phone number formatter, format phone numbers list, convert to +92 format, whatsapp number list cleaner, e164 formatter.
- **Title (40):** Phone Number List Formatter (+92, E.164)
- **Description (158):** Clean a messy phone list into one format: E.164, +92, national or WhatsApp links. Removes duplicates, flags invalid numbers and exports CSV or vCard. Private.
- **H1:** Phone Number List Formatter
- **Intro:** Paste numbers in any format and get one clean, deduplicated list, with invalid numbers set aside and Pakistan as the default country.
- **How to use:** 1. Paste the list. 2. Pick the default country. 3. Choose the output format. 4. Download CSV or vCard.
- **FAQ:** How do I convert 03xx numbers to +92? Can it make wa.me links? Why is a number invalid? Is my contact list uploaded?
- **Related:** Email list extractor, Duplicate line remover, Find and replace in bulk text.

### Email list extractor and cleaner (`/email-list-extractor-and-cleaner/`)

- **Intent:** pull emails out of text and clean the list.
- **Keywords:** email extractor, extract emails from text, email list cleaner, remove duplicate emails, email list validator.
- **Title (38):** Email Extractor and Email List Cleaner
- **Description (153):** Extract email addresses from any text, then lowercase, dedupe and flag typos, role addresses and disposable domains. Export TXT or CSV. Free and private.
- **H1:** Email List Extractor and Cleaner
- **Intro:** Paste any text and get a clean list of unique email addresses, with typos and throwaway domains flagged for you to decide.
- **How to use:** 1. Paste text or a file. 2. Choose cleaning options. 3. Review flags. 4. Copy or download.
- **FAQ:** Does it check if an inbox exists? Should I remove dots in Gmail addresses? What is a role address? Is my list stored?
- **Related:** Phone number list formatter, Duplicate line remover, Find and replace in bulk text.

### Regex generator from examples (`/regex-generator-from-examples/`)

- **Intent:** build a regex without writing it by hand.
- **Keywords:** regex generator, regex from examples, generate regular expression, regex builder online, regex maker.
- **Title (33):** Regex Generator from Example Text
- **Description (150):** Give examples that should and should not match and get a regular expression, explained token by token, with code for JavaScript, Python and PHP. Free.
- **H1:** Regex Generator from Examples
- **Intro:** List strings that should match and strings that should not, and get a tested regular expression with a plain explanation.
- **How to use:** 1. Add matching examples. 2. Add non-matching examples. 3. Adjust the strictness. 4. Copy the pattern or code.
- **FAQ:** Does it use AI? Which regex flavour is used? Why does it need counter-examples? Can it handle Urdu text?
- **Related:** Find and replace in bulk text, Phone number list formatter, Email list extractor.

### UUID/ULID/NanoID generator (`/uuid-ulid-nanoid-generator/`)

- **Intent:** generate unique IDs in bulk.
- **Keywords:** uuid generator, uuid v7 generator, ulid generator, nanoid generator, bulk uuid generator.
- **Title (43):** UUID v4, UUID v7, ULID and NanoID Generator
- **Description (152):** Generate UUID v4, time-ordered UUID v7, ULID or NanoID with a custom alphabet in bulk, using secure randomness. Copy or download. Free, in your browser.
- **H1:** UUID, ULID and NanoID Generator
- **Intro:** Generate up to 10,000 UUID v4, UUID v7, ULID or NanoID values with secure randomness, then copy or download them.
- **How to use:** 1. Pick the type. 2. Set the count. 3. Set NanoID length and alphabet if needed. 4. Copy or download.
- **FAQ:** UUID v4 or v7 for database keys? What is a ULID? How long should a NanoID be? Are these IDs truly random?
- **Related:** JWT decoder, Fake data with local formats, Mock JSON API from schema.

### SQL formatter with dialects (`/sql-formatter-with-dialects/`)

- **Intent:** make SQL readable.
- **Keywords:** sql formatter, sql beautifier, format sql online, postgresql formatter, mysql formatter, t-sql formatter.
- **Title (42):** SQL Formatter for PostgreSQL, MySQL, T-SQL
- **Description (157):** Format and beautify SQL for PostgreSQL, MySQL, SQL Server, SQLite, Oracle, BigQuery or Snowflake. Choose keyword case and indent. Free, runs in your browser.
- **H1:** SQL Formatter with Dialects
- **Intro:** Paste a query and get clean, indented SQL in your database's dialect, with keyword case and comma style under your control.
- **How to use:** 1. Paste SQL. 2. Pick the dialect. 3. Set case and indent. 4. Copy or download.
- **FAQ:** Does it change what my query does? Which dialects are supported? Can it minify SQL? Are comments kept?
- **Related:** JSON diff checker, Fake data with local formats, codeconvert CSV to SQL INSERT.

### Fake data with local formats (`/fake-data-with-local-formats/`)

- **Intent:** generate test data that looks local.
- **Keywords:** fake data generator pakistan, pakistani names generator, fake cnic format generator, test data generator, urdu names list.
- **Title (37):** Fake Test Data with Pakistani Formats
- **Description (155):** Generate test data with Pakistani names, cities, CNIC-format numbers and +92 mobiles, or Gulf and UK sets. Export JSON, CSV or SQL. For testing only. Free.
- **H1:** Fake Data with Local Formats
- **Intro:** Make realistic test rows with local names, cities and number formats, clearly marked as fake, in JSON, CSV or SQL.
- **How to use:** 1. Pick a locale set. 2. Choose fields. 3. Set count and seed. 4. Export.
- **FAQ:** Are the CNIC numbers real? Can I message the phone numbers? Can I get Urdu script names? Can I repeat the same data set?
- **Related:** Mock JSON API from schema, UUID/ULID/NanoID generator, SQL formatter.

### Site pages

| Page | Title (chars) | Description (chars) |
|---|---|---|
| Home | Git Command from Plain English - devutils (41) | Describe what you want in plain words and get the right git command, what each part does, how risky it is and how to undo it. Free, no AI, in browser. (150) |
| About | About Developer and Text Utilities (34) | Who builds Developer and Text Utilities, why every tool runs in your browser, and how each one is tested on real tokens, lists and time zones before release. (157) |
| Contact | Contact - Developer and Text Utilities (38) | Found a wrong result or want a new utility? Email Shoaib Arif or reach him on GitHub and LinkedIn. There is no contact form and no tracking of messages. (152) |
| Privacy | Privacy Policy - Developer and Text Utilities (45) | Tokens, passwords and lists you paste never leave your browser. See what is kept in localStorage, how to clear it, and how consent-based analytics work. (152) |
| Cookies | Cookie Policy - Developer and Text Utilities (44) | Every cookie and localStorage key used by Developer and Text Utilities, including the shared text tools keys, what each does and how to clear them all. (151) |
| Sponsors | Sponsor Developer and Text Utilities (36) | Place your product beside 19 free developer and text utilities used by developers, marketers and office teams. See how sponsor slots work and get in touch. (155) |

### Blog post outlines

**1. `clean-whatsapp-contact-list-plus-92-format`**

- **Angle:** a small business in Faisalabad has 2,000 customer numbers from WhatsApp, a sign-up sheet and an old Excel file in five formats; walk through turning them into one clean `+92` list and a vCard file without uploading the list anywhere.
- **Sections:** why the formats differ (`0300`, `92300`, `+92 300`, `0092`); the walk-through with the formatter; removing duplicates; landlines versus mobiles; common mistakes (leading zero lost in Excel, numbers stored as scientific notation); FAQ.
- **Links to:** Phone number list formatter, Duplicate line remover, Find and replace in bulk text, csvbench, the other post.
- **Verify first:** current Pakistani mobile prefix ranges from the PTA numbering plan; Excel's handling of leading zeros on import; vCard import behaviour on Android and iOS, tested on real devices.

**2. `jwt-expired-or-not-reading-exp-iat-nbf`**

- **Angle:** a developer gets 401s in the morning but not at night; walk through decoding the token, reading `exp`, `iat` and `nbf` as dates, finding a seconds-versus-milliseconds bug and clock skew between servers.
- **Sections:** what the three parts of a JWT are; decoding with the tool; reading the time claims; the milliseconds mistake; clock skew and leeway; why you should not trust a decoded token without verifying it; common mistakes; FAQ.
- **Links to:** JWT decoder, UUID/ULID/NanoID generator, Bcrypt hash tester, codeconvert cURL converter, the other post.
- **Verify first:** RFC 7519 claim definitions; leeway defaults in two popular JWT libraries (check their current docs); a real test token generated and decoded on the page.

## 9. Quality bar: not vibe coded

**Writing.**

- No em dashes or en dashes anywhere, including tool output notes and FAQ answers.
- None of the banned phrases from `docs/PROJECT_RULES.md`: no "unlock", "seamless", "elevate", "delve", "robust", "supercharge", "in today's fast-paced world".
- No fake testimonials, user counts or "used by teams at" lines.
- Plain voice with real situations: a token that expired at 09:00 PKT, a list of numbers from a Multan event, a meeting between Islamabad and Toronto during the week Canada changes its clocks.
- Risk and limits stated plainly: "This checks syntax only. It cannot tell if the inbox exists."

**Design.**

- No gradient hero, no emoji icons, no glassmorphism. The slate bar, the sidebar and the yellow caret are the identity.
- No default component-library look; tabs, toggles and tables are styled with the tokens in section 5.
- 8 px spacing scale, with 4 px steps inside dense tables and the sidebar.
- Real empty states with real examples; no lorem ipsum, no "Enter text here".

**Code.**

- Strict TypeScript. Pure logic in `lib/` by area: `lib/textnook/`, `lib/encodehash/`, `lib/datetools/`, `lib/huedesk/`, and new `lib/git/`, `lib/phone/`, `lib/email/`, `lib/fake/`, `lib/diff/`.
- Unit tests with real examples: known bcrypt vectors, RFC 9562 UUID test values, real Pakistani number formats, DST transitions for London and New York, a 1-million-line dedupe performance test.
- Add the missing tests for `jwt.ts` and `ids.ts` before new tools ship.
- No dead code; the `lib/datetools/holidays.ts` and `hijri.ts` modules must be used by the planner upgrade or removed.
- `node scripts/check-bundle.mjs` passes.

**Accuracy.**

- Each formula or rule has a test and a source comment: WCAG 2.2 relative luminance, APCA version, RFC 9562, RFC 7519, RFC 6902, NIST SP 800-63B.
- Changing data (phone metadata, disposable domain list, holiday lists, the git intent library) lives in dated data files, with a "last checked" date shown on each tool page.

## 10. Definition of done

**Tools**

- [ ] All 19 tools built in the sidebar shell and `ready: true`.
- [ ] Upgrades for the six finished tools shipped, with saved data from existing `localStorage` keys preserved.
- [ ] Secrets are never written to `localStorage` (checked by a test that scans the keys after using each secret field).

**Languages**

- [ ] English plus `es`, `pt`, `fr`, `de`, `ru`, `ar`, `ur`, `hi`, `id`, `zh` live with native copy.
- [ ] Key-parity check in CI.
- [ ] RTL checked for `ar` and `ur`, with code, numbers and the planner grid LTR.

**SEO**

- [ ] Titles and descriptions from section 8, within limits.
- [ ] Sitemaps with hreflang and `x-default`, robots.txt, canonicals.
- [ ] JSON-LD validated in the Rich Results Test.
- [ ] OG image per tool.
- [ ] Custom 404 with command search.
- [ ] Two blog posts published.

**Identity**

- [ ] Unbounded and PT Sans via `next/font`, tokens from section 5, cursor-blade caret built.
- [ ] Logo files in `public/brand/` (svg, horizontal, dark, favicon.ico, apple-touch-icon 180, og 1200x630).

**Accessibility**

- [ ] Keyboard-only pass through every tool and the sidebar.
- [ ] axe with no serious issues; contrast pairs from section 5 verified.
- [ ] Screen reader check of live result regions and the planner table.

**Tests and performance**

- [ ] Unit tests pass for every `lib/` module.
- [ ] Bundle check passes (under 150 KB gzip JS per route).
- [ ] Lighthouse CI 95+ in all categories on home and three tool pages.

**Legal and sponsors**

- [ ] About, Contact, Privacy Policy, Cookie Policy, Terms, Disclaimer and Sponsors pages per `docs/PROJECT_RULES.md`.
- [ ] Cookie policy lists every key: `tidytext.*`, `contrast-check:*`, `dt-tz-*`, `devutils:*`.
- [ ] Sponsor list with 5 slots beside every tool.

**Deployment**

- [ ] Deployed to https://toolvanta-devutils.netlify.app with headers active and verified in Search Console and Bing Webmaster.
