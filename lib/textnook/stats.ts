// Character and line counts, and the "−132 characters, −14 lines" summary.

/** Characters counted as code points (an emoji is one character). */
export function charCount(text: string): number {
  let n = text.length;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length) {
      const d = text.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) {
        n--;
        i++;
      }
    }
  }
  return n;
}

export function lineCount(text: string): number {
  if (text === "") return 0;
  let n = 1;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c === 10 || (c === 13 && text.charCodeAt(i + 1) !== 10)) n++;
  }
  return n;
}

const fmt = (n: number) => Math.abs(n).toLocaleString("en-US");
const sign = (n: number) => (n < 0 ? "−" : "+");
const plural = (n: number, one: string) => `${fmt(n)} ${one}${Math.abs(n) === 1 ? "" : "s"}`;

/** "−132 characters, −14 lines" or "No change in length". */
export function diffSummary(before: string, after: string): string {
  const dc = charCount(after) - charCount(before);
  const dl = lineCount(after) - lineCount(before);
  if (dc === 0 && dl === 0) return "Same number of characters and lines";
  const parts: string[] = [];
  if (dc !== 0) parts.push(`${sign(dc)}${plural(dc, "character")}`);
  if (dl !== 0) parts.push(`${sign(dl)}${plural(dl, "line")}`);
  return parts.join(", ");
}
