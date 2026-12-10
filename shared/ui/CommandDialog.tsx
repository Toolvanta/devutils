"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { searchIndex } from "../../content/search-index.ts";

/** The Ctrl/Cmd+K search dialog. Loaded on first open so it costs nothing on page load. */
export default function CommandDialog({
  onClose,
  placeholder,
  empty,
  faqLabel,
  locale,
}: {
  onClose: () => void;
  placeholder: string;
  empty: string;
  faqLabel: string;
  locale: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const entries = useMemo(() => searchIndex(locale), [locale]);

  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return entries.filter((e) => e.kind === "tool").slice(0, 12);
    return entries
      .map((e) => {
        const hay = `${e.title} ${e.sub} ${e.keywords}`.toLowerCase();
        let score = 0;
        for (const w of words) {
          if (!hay.includes(w)) return { e, score: -1 };
          score += e.title.toLowerCase().includes(w) ? 3 : 1;
        }
        if (e.kind === "tool") score += 2;
        return { e, score };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((r) => r.e);
  }, [q, entries]);

  useEffect(() => {
    input.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <div className="du-cmd-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="du-cmd" role="dialog" aria-modal="true" aria-label={placeholder}>
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={results[sel] ? `${listId}-${sel}` : undefined}
          value={q}
          placeholder={placeholder}
          onChange={(e) => {
            setQ(e.target.value);
            setSel(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setSel((s) => Math.min(s + 1, results.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setSel((s) => Math.max(s - 1, 0));
            } else if (e.key === "Enter" && results[sel]) {
              go(results[sel].href);
            }
          }}
        />
        {results.length ? (
          <ul id={listId} role="listbox">
            {results.map((r, i) => (
              <li key={`${r.href}${r.title}`} role="presentation">
                <a
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === sel}
                  href={r.href}
                  onMouseEnter={() => setSel(i)}
                  onClick={(e) => {
                    e.preventDefault();
                    go(r.href);
                  }}
                >
                  {r.kind === "faq" && <span className="tk-eyebrow">{faqLabel}</span>}
                  {r.title}
                  <small>{r.sub}</small>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p role="status">{empty}</p>
        )}
      </div>
    </div>
  );
}
