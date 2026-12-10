// Dialects offered by the formatter, mapped to sql-formatter 15.x language ids.
// Verified against sql-formatter@15.10.0 `supportedDialects` (bigquery, mariadb, mysql, plsql, postgresql,
// sqlite, sql, tsql, snowflake and others).
export type DialectId = "sql" | "postgresql" | "mysql" | "mariadb" | "tsql" | "sqlite" | "plsql" | "bigquery" | "snowflake";

export const DIALECTS: { id: DialectId; label: string; notes: string }[] = [
  { id: "sql", label: "Standard SQL", notes: "ANSI SQL; pick your database for dialect-specific syntax." },
  { id: "postgresql", label: "PostgreSQL", notes: "$1 parameters, :: casts, $$ dollar quoting." },
  { id: "mysql", label: "MySQL", notes: "`backtick` names, # comments, ? placeholders." },
  { id: "mariadb", label: "MariaDB", notes: "Same quoting as MySQL." },
  { id: "tsql", label: "SQL Server (T-SQL)", notes: "[bracket] names, GO batch separators, @variables." },
  { id: "sqlite", label: "SQLite", notes: "?, ?NNN, :name and @name parameters." },
  { id: "plsql", label: "Oracle PL/SQL", notes: "DECLARE ... BEGIN ... END blocks, := assignment." },
  { id: "bigquery", label: "BigQuery", notes: "`project.dataset.table` names, @params." },
  { id: "snowflake", label: "Snowflake", notes: "$$ strings, :: casts." },
];

export function lexOptionsFor(d: DialectId) {
  return { hashComments: d === "mysql" || d === "mariadb", brackets: d === "tsql" };
}
