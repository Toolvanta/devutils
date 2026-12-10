import type { ToolCopy } from "../types";

export const copy: ToolCopy = {
  steps: [
    { title: "Paste SQL", text: "Paste one query or a whole migration file, up to 2 MB. The examples show a report, a CREATE TABLE and a stored procedure." },
    { title: "Pick the dialect", text: "Choose PostgreSQL, MySQL, MariaDB, SQL Server, SQLite, Oracle PL/SQL, BigQuery, Snowflake or Standard SQL so casts, quotes and parameters are read correctly." },
    { title: "Set case and indent", text: "Choose upper, lower or unchanged keywords, 2 spaces, 4 spaces or tabs, and trailing or leading commas." },
    { title: "Copy or download", text: "Copy the result or download it as a .sql file. The options, not the SQL, are saved for next time." },
  ],
  faqs: [
    {
      q: "Does it change what my query does?",
      a: "No. Only whitespace, line breaks and the letter case of keywords change. Strings, quoted names, numbers, comments and parameters are kept exactly as written. If the formatter cannot read part of the query it shows an error instead of guessing.",
    },
    {
      q: "Which dialects are supported?",
      a: "Standard SQL, PostgreSQL, MySQL, MariaDB, SQL Server (T-SQL), SQLite, Oracle PL/SQL, BigQuery and Snowflake, using the open source sql-formatter library version 15.10. Picking the right dialect matters: PostgreSQL understands $1 parameters and :: casts, SQL Server understands [bracketed] names and GO, MySQL understands backticks.",
    },
    {
      q: "Can it minify SQL?",
      a: "Yes. Tick Minify to one line in Advanced options. Whitespace outside strings is collapsed to single spaces, and -- comments are turned into /* */ comments so they cannot comment out the rest of the line.",
    },
    {
      q: "Are comments kept?",
      a: "Always. Line comments and block comments stay where they were, in formatted and minified output.",
    },
    {
      q: "What about template placeholders like {{ var }} or :name?",
      a: "They are recognised and kept intact: {{ var }} from dbt or Jinja, :name and ? from application code, $1 in PostgreSQL and @param in SQL Server. The page lists the placeholders it found under the result.",
    },
  ],
  privacy: "Your SQL stays in this tab and is never uploaded or saved. Only the formatting options are saved in localStorage (devutils:sql-formatter-with-dialects).",
};
