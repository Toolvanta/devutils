import type { ToolCopy } from "../types";
import { copy as sql } from "./sql-formatter-with-dialects";

/** English page copy by tool slug (steps, FAQ, privacy note). Used by the pages and the command search. */
export const TOOL_COPY: Record<string, ToolCopy> = {
  "sql-formatter-with-dialects": sql,
};
