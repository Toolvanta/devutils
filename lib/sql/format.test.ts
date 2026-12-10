import { test } from "node:test";
import assert from "node:assert/strict";
import { format } from "sql-formatter";
import { alignAs, DEFAULT_SQL_OPTIONS, findPlaceholders, formatSql, highlightSql, minifySql, toLeadingCommas, type FormatFn } from "./format.ts";
import { lex, SqlLexError } from "./lex.ts";

const fmt = format as unknown as FormatFn;
const REPORT =
  "select u.id, u.name as user_name, (select count(*) from orders o where o.user_id = u.id) as order_count, case when u.active then 'yes' else 'no' end as status from users u left join teams t on t.id = u.team_id where u.created_at > $1::date order by u.id";

test("formats the default PostgreSQL report query with uppercase keywords and 2-space indent", () => {
  const r = formatSql(REPORT, DEFAULT_SQL_OPTIONS, fmt);
  assert.ok(r.ok);
  assert.match(r.sql, /^SELECT\n {2}u\.id,\n {2}u\.name AS user_name,/);
  assert.match(r.sql, /LEFT JOIN teams t ON t\.id = u\.team_id/);
  assert.match(r.sql, /\$1::date/);
  assert.match(r.sql, /CASE\n {4}WHEN u\.active THEN 'yes'/);
});

test("lowercase keywords and 4-space indent", () => {
  const r = formatSql("SELECT a FROM t", { ...DEFAULT_SQL_OPTIONS, keywordCase: "lower", indent: "4" }, fmt);
  assert.ok(r.ok);
  assert.equal(r.sql, "select\n    a\nfrom\n    t");
});

test("tab indent", () => {
  const r = formatSql("select a from t", { ...DEFAULT_SQL_OPTIONS, indent: "tab" }, fmt);
  assert.ok(r.ok);
  assert.equal(r.sql, "SELECT\n\ta\nFROM\n\tt");
});

test("leading commas move the comma to the next line", () => {
  assert.equal(toLeadingCommas("SELECT\n  a,\n  b,\n  c\nFROM\n  t"), "SELECT\n  a\n, b\n, c\nFROM\n  t");
  const r = formatSql("select a, b from t", { ...DEFAULT_SQL_OPTIONS, commas: "leading" }, fmt);
  assert.ok(r.ok);
  assert.equal(r.sql, "SELECT\n  a\n, b\nFROM\n  t");
});

test("leading commas leave commas inside comments alone", () => {
  assert.equal(toLeadingCommas("  a, -- note,\n  b"), "  a, -- note,\n  b");
});

test("align AS aliases in a column list", () => {
  assert.equal(alignAs("  u.id AS id,\n  u.created_at AS created,\n  x"), "  u.id         AS id,\n  u.created_at AS created,\n  x");
  // " as " inside a string is not an alias
  assert.equal(alignAs("  'a as b' x,\n  c AS d"), "  'a as b' x,\n  c AS d");
});

test("SQL Server brackets and GO batches", () => {
  const r = formatSql("select [order id] from [dbo].[orders]\nGO\nselect 1", { ...DEFAULT_SQL_OPTIONS, dialect: "tsql" }, fmt);
  assert.ok(r.ok);
  assert.match(r.sql, /\[order id\]/);
  assert.match(r.sql, /\nGO\n/);
});

test("MySQL backticks and ? placeholders stay intact", () => {
  const r = formatSql("select `name` from t where id = ? and a = :name", { ...DEFAULT_SQL_OPTIONS, dialect: "mysql" }, fmt);
  assert.ok(r.ok);
  assert.match(r.sql, /`name`/);
  assert.match(r.sql, /id = \?/);
  assert.match(r.sql, /a = :name/);
  assert.ok(r.notes.some((n) => n.includes("placeholder")));
});

test("template placeholders {{ var }} survive formatting", () => {
  const r = formatSql("select * from t where team = {{ team }}", DEFAULT_SQL_OPTIONS, fmt);
  assert.ok(r.ok);
  assert.match(r.sql, /team = \{\{ team \}\}/);
  assert.deepEqual(findPlaceholders("a = {{ x }} and b = $2", "postgresql"), ["{{ x }}", "$2"]);
});

test("unterminated string reports line and column", () => {
  const r = formatSql("select 1;\nselect 'abc from t", DEFAULT_SQL_OPTIONS, fmt);
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.line, 2);
    assert.equal(r.column, 8);
    assert.match(r.error, /never closed/);
  }
});

test("lexer: doubled quotes, dollar quoting and block comments", () => {
  const toks = lex("select 'it''s', $$a ; b$$ /* c */", {});
  assert.deepEqual(
    toks.filter((t) => t.kind !== "ws").map((t) => t.kind),
    ["word", "string", "punct", "string", "comment"],
  );
  assert.throws(() => lex("/* open", {}), SqlLexError);
});

test("minify keeps strings and comments, collapses whitespace", () => {
  assert.equal(minifySql("SELECT\n  a ,  'x  y'\nFROM t -- tail\n", "postgresql"), "SELECT a, 'x  y' FROM t /* tail */");
  assert.equal(minifySql("select count( * ) from t", "postgresql"), "select count(*) from t");
});

test("over 2 MB is refused", () => {
  const r = formatSql("x".repeat(2 * 1024 * 1024 + 1), DEFAULT_SQL_OPTIONS, fmt);
  assert.equal(r.ok, false);
});

test("highlight marks keywords, strings and numbers", () => {
  const spans = highlightSql("SELECT 'a', 1 FROM t", "postgresql");
  assert.deepEqual(
    spans.filter((s) => s.kind !== "plain").map((s) => s.kind),
    ["kw", "str", "num", "kw"],
  );
});
