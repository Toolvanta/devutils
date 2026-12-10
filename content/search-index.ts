import { localizedPath } from "#shared/seo";
import { site } from "../site.config";
import { TOOL_COPY } from "./tools/index";

export type SearchEntry = { href: string; title: string; sub: string; keywords: string; kind: "tool" | "faq" };

/** Tools and their FAQ questions for the Ctrl/Cmd+K search. Only loaded with the search dialog. */
export function searchIndex(locale = "en"): SearchEntry[] {
  const tools = process.env.NODE_ENV === "production" ? site.tools.filter((t) => t.ready) : site.tools;
  const out: SearchEntry[] = [];
  for (const t of tools) {
    const href = localizedPath(t.slug, locale);
    out.push({ href, title: t.name, sub: t.h1 ?? t.description, keywords: (t.keywords ?? []).join(" "), kind: "tool" });
    for (const f of TOOL_COPY[t.slug]?.faqs ?? []) {
      out.push({ href: `${href}#tk-faq`, title: f.q, sub: t.name, keywords: f.a.slice(0, 200), kind: "faq" });
    }
  }
  return out;
}
