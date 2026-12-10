import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { TOOL_COPY } from "../../content/tools";
import { site } from "../../site.config";
import { Tool } from "./Tool";

const SLUG = "sql-formatter-with-dialects";
const COPY = TOOL_COPY[SLUG];
export const metadata = pageMetadata(site, SLUG);

const ABOUT = (
  <>
    <h2>How the formatting works</h2>
    <p>
      The query is read by <a href="https://github.com/sql-formatter-org/sql-formatter">sql-formatter</a> (version 15.10, MIT licence) using the grammar of the dialect you pick, then printed again with
      one clause per line: <code>SELECT</code>, <code>FROM</code>, <code>WHERE</code>, <code>GROUP BY</code> and so on each start a new line and their contents are indented beneath them. Subqueries and{" "}
      <code>CASE</code> expressions get their own indented block. Leading commas and aligned aliases are applied afterwards by this page, line by line, outside strings and comments.
    </p>
    <h2>Dialect details that trip up generic formatters</h2>
    <ul>
      <li>
        <strong>PostgreSQL:</strong> <code>$1</code> parameters, <code>::date</code> casts and <code>$$ ... $$</code> function bodies.
      </li>
      <li>
        <strong>MySQL and MariaDB:</strong> <code>`backtick`</code> names and <code>#</code> comments.
      </li>
      <li>
        <strong>SQL Server:</strong> <code>[Invoice No]</code> names, <code>@variables</code> and <code>GO</code> between batches.
      </li>
      <li>
        <strong>Oracle PL/SQL:</strong> <code>DECLARE ... BEGIN ... END</code> blocks and <code>:=</code> assignment.
      </li>
    </ul>
    <h2>Limits</h2>
    <p>
      An unterminated string or comment is reported with its line and column before anything is formatted. Very long <code>IN (...)</code> lists are wrapped but their values are never reordered. The formatter
      does not check that tables or columns exist; it only reads the shape of the SQL. To turn CSV rows into INSERT statements, use the CSV to SQL converter on{" "}
      <a href="https://toolvanta-codeconvert.netlify.app">codeconvert</a>.
    </p>
  </>
);

export default function Page() {
  return (
    <ToolPage site={site} slug={SLUG} steps={COPY.steps} faqs={COPY.faqs} about={ABOUT} privacy={COPY.privacy}>
      <Tool />
    </ToolPage>
  );
}
