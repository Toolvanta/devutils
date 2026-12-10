"use client";

import { useEffect, useMemo, useState } from "react";
import { CopyButton } from "#shared/ui";
import { DIALECTS, type DialectId } from "../../lib/sql/dialects";
import { DEFAULT_SQL_OPTIONS, formatSql, highlightSql, type FormatFn, type SqlOptions } from "../../lib/sql/format";
import { DownloadButton, LibLoading, ResetBar, Seg, useRunCopyKeys, useSaved } from "../_components/du/kit";

const SLUG = "sql-formatter-with-dialects";

export const SAMPLES: { id: string; label: string; dialect: DialectId; sql: string }[] = [
  {
    id: "report",
    label: "Reporting query with joins",
    dialect: "postgresql",
    sql: "select u.id, u.name as customer, (select count(*) from orders o where o.user_id = u.id and o.status <> 'cancelled') as order_count, case when u.city = 'Lahore' then 'Punjab' when u.city = 'Karachi' then 'Sindh' else 'Other' end as province, sum(p.amount_pkr) as paid_pkr from users u left join payments p on p.user_id = u.id where u.created_at >= $1::date group by u.id, u.name, u.city having sum(p.amount_pkr) > 5000 order by paid_pkr desc limit 50;",
  },
  {
    id: "migration",
    label: "Migration with CREATE TABLE",
    dialect: "mysql",
    sql: "create table `orders` (`id` bigint unsigned not null auto_increment, `user_id` bigint unsigned not null, `total_pkr` decimal(12,2) not null default 0, `status` enum('pending','paid','cancelled') not null default 'pending', `created_at` timestamp null default current_timestamp, primary key (`id`), key `orders_user_id_index` (`user_id`), constraint `orders_user_id_foreign` foreign key (`user_id`) references `users` (`id`) on delete cascade) engine=InnoDB default charset=utf8mb4;",
  },
  {
    id: "proc",
    label: "SQL Server stored procedure",
    dialect: "tsql",
    sql: "create procedure dbo.GetOverdueInvoices @Days int = 30 as begin set nocount on; select i.[Invoice No], c.[Name], datediff(day, i.DueDate, getdate()) as DaysOverdue from dbo.Invoices i inner join dbo.Customers c on c.Id = i.CustomerId where i.PaidAt is null and datediff(day, i.DueDate, getdate()) > @Days order by DaysOverdue desc; end\nGO",
  },
];

type Saved = SqlOptions;
const DEFAULTS: Saved = DEFAULT_SQL_OPTIONS;

let formatter: FormatFn | null = null;

/** Options-only share links (?d=postgresql&k=upper...): the SQL itself is never put in the URL. */
function readUrl(): Partial<SqlOptions> {
  const q = new URLSearchParams(window.location.search);
  const p: Partial<SqlOptions> = {};
  const d = q.get("d");
  if (d && DIALECTS.some((x) => x.id === d)) p.dialect = d as DialectId;
  const k = q.get("k");
  if (k === "upper" || k === "lower" || k === "preserve") p.keywordCase = k;
  const i = q.get("i");
  if (i === "2" || i === "4" || i === "tab") p.indent = i;
  const c = q.get("c");
  if (c === "leading" || c === "trailing") p.commas = c;
  return p;
}

export function Tool() {
  const { s, patch, reset, undo, canUndo } = useSaved<Saved>(SLUG, DEFAULTS);
  const [sql, setSql] = useState(SAMPLES[0].sql);
  const [ready, setReady] = useState(formatter !== null);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const fromUrl = readUrl();
    if (Object.keys(fromUrl).length) patch(fromUrl);
    if (formatter) return;
    import("sql-formatter")
      .then((m) => {
        formatter = m.format as unknown as FormatFn;
        setReady(true);
      })
      .catch(() => setLoadError("The formatter could not be loaded. Check your connection and reload the page."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const result = useMemo(() => (ready && formatter && sql.trim() ? formatSql(sql, s, formatter) : null), [ready, sql, s]);
  const out = result?.ok ? result.sql : "";
  const spans = useMemo(() => (out && out.length < 200_000 ? highlightSql(out, s.dialect) : null), [out, s.dialect]);
  useRunCopyKeys(null, out);

  const shareUrl = typeof window === "undefined" ? "" : `${window.location.origin}${window.location.pathname}?d=${s.dialect}&k=${s.keywordCase}&i=${s.indent}&c=${s.commas}`;
  const dialect = DIALECTS.find((d) => d.id === s.dialect) ?? DIALECTS[0];

  return (
    <div>
      <div className="du-grid">
        <label className="tk-field">
          <span className="tk-field-label">Dialect</span>
          <span className="tk-field-control">
            <select value={s.dialect} onChange={(e) => patch({ dialect: e.target.value as DialectId })}>
              {DIALECTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </span>
          <span className="tk-field-hint">{dialect.notes}</span>
        </label>
        <Seg label="Keywords" value={s.keywordCase} onChange={(keywordCase) => patch({ keywordCase })} options={[{ value: "upper", label: "UPPER" }, { value: "lower", label: "lower" }, { value: "preserve", label: "As typed" }]} />
        <Seg label="Indent" value={s.indent} onChange={(indent) => patch({ indent })} options={[{ value: "2", label: "2 spaces" }, { value: "4", label: "4 spaces" }, { value: "tab", label: "Tab" }]} />
        <Seg label="Commas" value={s.commas} onChange={(commas) => patch({ commas })} options={[{ value: "trailing", label: "Trailing" }, { value: "leading", label: "Leading" }]} />
      </div>
      <details className="du-adv">
        <summary>Advanced options</summary>
        <div className="du-grid">
          <Seg label="Lines between queries" value={String(s.linesBetween) as "1" | "2"} onChange={(v) => patch({ linesBetween: v === "2" ? 2 : 1 })} options={[{ value: "1", label: "1" }, { value: "2", label: "2" }]} />
          <label className="tk-field">
            <span className="tk-field-label">Expression width: {s.width} characters</span>
            <input type="range" min={40} max={120} step={5} value={s.width} onChange={(e) => patch({ width: Number(e.target.value) })} />
            <span className="tk-field-hint">Short expressions in brackets stay on one line up to this width.</span>
          </label>
        </div>
        <div className="du-checks">
          <label>
            <input type="checkbox" checked={s.alignAliases} onChange={(e) => patch({ alignAliases: e.target.checked })} /> Align AS aliases
          </label>
          <label>
            <input type="checkbox" checked={s.minify} onChange={(e) => patch({ minify: e.target.checked })} /> Minify to one line
          </label>
        </div>
        <p className="tk-muted">Comments are always kept. When minifying, -- comments become /* */ so they cannot swallow the rest of the line.</p>
      </details>

      <div className="du-out-head">
        <h2 id="sql-in">Your SQL</h2>
        <div>
          {SAMPLES.map((x) => (
            <button
              key={x.id}
              type="button"
              className="tk-btn tk-btn-ghost tk-btn-sm"
              onClick={() => {
                setSql(x.sql);
                patch({ dialect: x.dialect });
              }}
            >
              {x.label}
            </button>
          ))}
          <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => setSql("")} disabled={!sql}>
            Clear example
          </button>
        </div>
      </div>
      <textarea className="du-area" aria-labelledby="sql-in" value={sql} spellCheck={false} onChange={(e) => setSql(e.target.value)} rows={7} placeholder="Paste a query, for example: select id, name from users where city = 'Multan'" />

      <div className="du-out-head">
        <h2 id="sql-out">Formatted SQL</h2>
        <div className="du-sticky-actions">
          <CopyButton text={out} />
          <DownloadButton text={out} name="formatted.sql" type="application/sql" />
        </div>
      </div>
      {!ready && !loadError && <LibLoading what="SQL formatting rules" kb={81} />}
      {loadError && <p className="du-err">{loadError}</p>}
      {!sql.trim() && <p className="tk-muted">Paste any SELECT, INSERT, CREATE TABLE or procedure. Up to 2 MB.</p>}
      {result && !result.ok && (
        <p className="du-err" role="alert">
          {result.error}
        </p>
      )}
      {out && (
        <pre className="du-code" aria-labelledby="sql-out" tabIndex={0}>
          {spans
            ? spans.map((sp, i) => (sp.kind === "plain" ? sp.text : <span key={i} className={`hl-${sp.kind}`}>{sp.text}</span>))
            : out}
        </pre>
      )}
      {result?.ok && result.notes.length > 0 && (
        <ul className="tk-muted">
          {result.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
      )}
      <ResetBar onReset={reset} onUndo={undo} canUndo={canUndo}>
        <CopyButton text={shareUrl} label="Copy link to these options" />
      </ResetBar>
    </div>
  );
}
