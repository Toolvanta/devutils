import { lexOptionsFor, type DialectId } from "./dialects.ts";
import { lex, SqlLexError, type Tok } from "./lex.ts";

export type SqlOptions = {
  dialect: DialectId;
  keywordCase: "upper" | "lower" | "preserve";
  indent: "2" | "4" | "tab";
  commas: "trailing" | "leading";
  linesBetween: 1 | 2;
  minify: boolean;
  alignAliases: boolean;
  /** Characters before an expression in parentheses is wrapped (40 to 120). */
  width: number;
};

export const DEFAULT_SQL_OPTIONS: SqlOptions = {
  dialect: "postgresql",
  keywordCase: "upper",
  indent: "2",
  commas: "trailing",
  linesBetween: 1,
  minify: false,
  alignAliases: false,
  width: 50,
};

/** The subset of sql-formatter's API we use, injected so the logic is testable without a bundler. */
export type FormatFn = (sql: string, cfg: Record<string, unknown>) => string;

export type SqlResult = { ok: true; sql: string; notes: string[] } | { ok: false; error: string; line?: number; column?: number };

export const MAX_SQL_CHARS = 2 * 1024 * 1024;

const PLACEHOLDER_REGEX = String.raw`\{\{\s*[\w.]+\s*\}\}`;

/** Placeholders the formatter must keep untouched: {{ var }}, :name, ?, $1, @param. */
export function findPlaceholders(sql: string, dialect: DialectId): string[] {
  let toks: Tok[];
  try {
    toks = lex(sql, lexOptionsFor(dialect));
  } catch {
    return [];
  }
  return [...new Set(toks.filter((t) => t.kind === "param").map((t) => t.text))];
}

function paramTypesFor(d: DialectId) {
  const custom = [{ regex: PLACEHOLDER_REGEX }];
  switch (d) {
    case "postgresql":
      return { numbered: ["$"], named: [":"], custom };
    case "tsql":
      return { named: ["@", ":"], custom };
    case "mysql":
    case "mariadb":
      return { positional: true, named: [":"], custom };
    case "plsql":
      return { numbered: [":"], named: [":"], custom };
    case "sqlite":
      return { positional: true, numbered: ["?"], named: [":", "@", "$"], custom };
    case "bigquery":
      return { positional: true, named: ["@"], custom };
    case "snowflake":
      return { custom };
    default:
      return { positional: true, named: [":"], custom };
  }
}

/** Moves the trailing comma of each line to the start of the next line ("leading comma" style). */
export function toLeadingCommas(sql: string): string {
  const lines = sql.split("\n");
  for (let i = 0; i < lines.length - 1; i++) {
    const m = /^(.*\S),\s*$/.exec(lines[i]);
    if (!m || /--/.test(lines[i]) || /^\s*\/\*/.test(lines[i])) continue;
    let j = i + 1;
    while (j < lines.length && lines[j].trim() === "") j++;
    if (j >= lines.length) continue;
    lines[i] = m[1];
    const ind = /^\s*/.exec(lines[j])![0];
    const shift = ind.length >= 2 && ind[0] === " " ? ind.slice(2) : ind;
    lines[j] = `${shift}, ${lines[j].slice(ind.length)}`;
  }
  return lines.join("\n");
}

/** Lines up " AS alias" in runs of lines with the same indentation (outside strings). */
export function alignAs(sql: string): string {
  const lines = sql.split("\n");
  const asAt = (line: string): number => {
    let quote = "";
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (quote) {
        if (c === quote) quote = "";
        continue;
      }
      if (c === "'" || c === '"' || c === "`") quote = c;
      else if (c === "-" && line[i + 1] === "-") return -1;
      else if (/\s/.test(c) && /^\s+as\s+\S/i.test(line.slice(i))) return i;
    }
    return -1;
  };
  let i = 0;
  while (i < lines.length) {
    const ind = /^\s*/.exec(lines[i])![0];
    let j = i;
    const run: number[] = [];
    while (j < lines.length && /^\s*/.exec(lines[j])![0] === ind && lines[j].trim() !== "") {
      run.push(j);
      j++;
    }
    const withAs = run.filter((k) => asAt(lines[k]) >= 0);
    if (withAs.length >= 2) {
      const col = Math.max(...withAs.map((k) => lines[k].slice(0, asAt(lines[k])).trimEnd().length));
      for (const k of withAs) {
        const at = asAt(lines[k]);
        const head = lines[k].slice(0, at).trimEnd();
        const tail = lines[k].slice(at).trimStart();
        lines[k] = `${head.padEnd(col)} ${tail}`;
      }
    }
    i = Math.max(j, i + 1);
  }
  return lines.join("\n");
}

/** One-line SQL: whitespace collapsed outside strings; comments kept (line comments become block comments). */
export function minifySql(sql: string, dialect: DialectId): string {
  const toks = lex(sql, lexOptionsFor(dialect));
  let out = "";
  for (const t of toks) {
    if (t.kind === "ws") {
      if (out && !out.endsWith(" ")) out += " ";
      continue;
    }
    if (t.kind === "comment") {
      const body = t.text.startsWith("/*") ? t.text : `/* ${t.text.replace(/^(--|#)\s?/, "").replace(/\*\//g, "* /").trimEnd()} */`;
      out += body;
      continue;
    }
    if (t.kind === "punct" && /^[),;]$/.test(t.text)) out = out.replace(/ $/, "");
    out += t.text;
    if (t.kind === "punct" && t.text === "(") {
      /* no space after ( */
    }
  }
  return out.replace(/\( /g, "(").trim();
}

/** Formats SQL with the given sql-formatter function plus this tool's own options (comma style, alias alignment, minify). */
export function formatSql(input: string, o: SqlOptions, format: FormatFn): SqlResult {
  if (input.length > MAX_SQL_CHARS) return { ok: false, error: "This SQL is larger than 2 MB. Split it into smaller files." };
  const notes: string[] = [];
  try {
    lex(input, lexOptionsFor(o.dialect));
  } catch (e) {
    if (e instanceof SqlLexError) return { ok: false, error: e.message, line: e.line, column: e.column };
    throw e;
  }
  const placeholders = findPlaceholders(input, o.dialect);
  if (placeholders.length) notes.push(`Kept ${placeholders.length} placeholder${placeholders.length === 1 ? "" : "s"} as written: ${placeholders.slice(0, 6).join(", ")}${placeholders.length > 6 ? " ..." : ""}`);
  if (o.minify) return { ok: true, sql: minifySql(input, o.dialect), notes };
  let sql: string;
  try {
    sql = format(input, {
      language: o.dialect,
      keywordCase: o.keywordCase,
      dataTypeCase: o.keywordCase,
      functionCase: o.keywordCase === "upper" ? "upper" : o.keywordCase === "lower" ? "lower" : "preserve",
      tabWidth: o.indent === "4" ? 4 : 2,
      useTabs: o.indent === "tab",
      linesBetweenQueries: o.linesBetween,
      expressionWidth: Math.min(120, Math.max(40, o.width)),
      paramTypes: paramTypesFor(o.dialect),
    });
  } catch (e) {
    const msg = (e as Error).message.split("\n")[0];
    const m = /line (\d+) column (\d+)/i.exec(msg);
    return {
      ok: false,
      error: `${msg}${o.dialect === "sql" ? " Standard SQL is strict; choosing your database's dialect often fixes this." : ""}`,
      ...(m ? { line: Number(m[1]), column: Number(m[2]) } : {}),
    };
  }
  if (o.alignAliases) sql = alignAs(sql);
  if (o.commas === "leading") sql = toLeadingCommas(sql);
  const longIn = /\bIN\s*\(([^()]{400,})\)/i.exec(input);
  if (longIn) notes.push("A long IN (...) list was kept as wrapped by the formatter; values inside it are not reordered.");
  return { ok: true, sql, notes };
}

const KEYWORDS = new Set(
  (
    "select from where and or not in is null like between join left right inner outer full cross on as group by order having limit offset " +
    "insert into values update set delete create table view index drop alter add column primary key foreign references unique default " +
    "case when then else end union all distinct exists with recursive returning begin commit rollback declare go procedure function " +
    "return returns if while loop for into asc desc top fetch next rows only over partition window cast true false using natural " +
    "constraint check grant revoke trigger exec execute merge matched replace temporary temp lateral interval"
  ).split(" "),
);

export type HlKind = "kw" | "str" | "num" | "com" | "param" | "plain";

/** Splits SQL into highlight spans. Never throws: on a lexer error the whole text is returned plain. */
export function highlightSql(sql: string, dialect: DialectId): { kind: HlKind; text: string }[] {
  try {
    return lex(sql, lexOptionsFor(dialect)).map((t) => ({
      kind:
        t.kind === "string" ? "str" : t.kind === "number" ? "num" : t.kind === "comment" ? "com" : t.kind === "param" ? "param" : t.kind === "word" && KEYWORDS.has(t.text.toLowerCase()) ? "kw" : "plain",
      text: t.text,
    }));
  } catch {
    return [{ kind: "plain", text: sql }];
  }
}
