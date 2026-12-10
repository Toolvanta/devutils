// A small SQL lexer used for minifying, highlighting, placeholder detection and post-format tweaks.
// It only needs to know where strings, quoted identifiers and comments start and end, so it is dialect-light:
// '...' with '' escapes (and E'..\'..' backslash escapes), "...", `...` (MySQL), [...] (SQL Server),
// $$...$$ and $tag$...$tag$ (PostgreSQL dollar quoting), -- and # line comments, /* */ block comments.

export type TokKind = "ws" | "string" | "ident" | "comment" | "number" | "word" | "param" | "punct";
export type Tok = { kind: TokKind; text: string; start: number };

export class SqlLexError extends Error {
  line: number;
  column: number;
  constructor(message: string, line: number, column: number) {
    super(message);
    this.line = line;
    this.column = column;
  }
}

export function lineCol(src: string, index: number): { line: number; column: number } {
  let line = 1;
  let last = -1;
  for (let i = 0; i < index; i++) if (src.charCodeAt(i) === 10) {
    line++;
    last = i;
  }
  return { line, column: index - last };
}

const WORD = /[\p{L}\p{N}_@#$]/u;

export function lex(src: string, opts: { hashComments?: boolean; brackets?: boolean } = {}): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  const n = src.length;
  const push = (kind: TokKind, end: number) => {
    out.push({ kind, text: src.slice(i, end), start: i });
    i = end;
  };
  const unterminated = (what: string, at: number) => {
    const { line, column } = lineCol(src, at);
    throw new SqlLexError(`Line ${line}, column ${column}: this ${what} is never closed.`, line, column);
  };
  while (i < n) {
    const c = src[i];
    const c2 = src.slice(i, i + 2);
    if (/\s/.test(c)) {
      let j = i + 1;
      while (j < n && /\s/.test(src[j])) j++;
      push("ws", j);
    } else if (c2 === "--" || (opts.hashComments && c === "#" && !/[\p{L}\p{N}_]/u.test(src[i - 1] ?? ""))) {
      let j = src.indexOf("\n", i);
      if (j < 0) j = n;
      push("comment", j);
    } else if (c2 === "/*") {
      const j = src.indexOf("*/", i + 2);
      if (j < 0) unterminated("block comment", i);
      push("comment", j + 2);
    } else if (c === "'" || ((c === "E" || c === "e" || c === "N" || c === "n") && src[i + 1] === "'")) {
      const backslash = c === "E" || c === "e";
      let j = src.indexOf("'", i) + 1;
      for (;;) {
        if (j >= n) unterminated("string", i);
        if (backslash && src[j] === "\\") {
          j += 2;
          continue;
        }
        if (src[j] === "'") {
          if (src[j + 1] === "'") {
            j += 2;
            continue;
          }
          break;
        }
        j++;
      }
      push("string", j + 1);
    } else if (c === '"' || c === "`" || (c === "[" && opts.brackets)) {
      const close = c === "[" ? "]" : c;
      let j = i + 1;
      for (;;) {
        if (j >= n) unterminated(c === '"' ? "quoted name" : c === "`" ? "backtick name" : "[bracketed] name", i);
        if (src[j] === close) {
          if (src[j + 1] === close) {
            j += 2;
            continue;
          }
          break;
        }
        j++;
      }
      push("ident", j + 1);
    } else if (c === "$" && /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.test(src.slice(i, i + 40))) {
      const tag = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(src.slice(i))![0];
      const j = src.indexOf(tag, i + tag.length);
      if (j < 0) unterminated("dollar-quoted string", i);
      push("string", j + tag.length);
    } else if (c === "{" && src[i + 1] === "{") {
      const j = src.indexOf("}}", i + 2);
      if (j < 0) unterminated("{{ placeholder", i);
      push("param", j + 2);
    } else if ((c === ":" && /[A-Za-z_]/.test(src[i + 1] ?? "") && src[i - 1] !== ":") || (c === "$" && /\d/.test(src[i + 1] ?? "")) || c === "?") {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++;
      push("param", j);
    } else if (/\d/.test(c) || (c === "." && /\d/.test(src[i + 1] ?? ""))) {
      const m = /^(0x[0-9a-f]+|\d*\.?\d+(e[+-]?\d+)?)/i.exec(src.slice(i))!;
      push("number", i + m[0].length);
    } else if (WORD.test(c)) {
      let j = i + 1;
      while (j < n && WORD.test(src[j])) j++;
      push("word", j);
    } else {
      push("punct", i + (c2 === "::" || c2 === "<=" || c2 === ">=" || c2 === "<>" || c2 === "!=" || c2 === ":=" || c2 === "||" ? 2 : 1));
    }
  }
  return out;
}
