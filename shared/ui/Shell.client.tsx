"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export type SideItem = { href: string; name: string; key?: string; abbr: string };
export type SideGroup = { label: string; items: SideItem[] };

const TOOLS_EVENT = "du:tools";
const SEARCH_EVENT = "du:search";
const RAIL_KEY = "devutils:rail";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const typingTarget = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
};

/** Header button that opens the sidebar drawer on small screens. */
export function ToolsButton({ label }: { label: string }) {
  return (
    <button type="button" className="du-tools-btn" onClick={() => window.dispatchEvent(new Event(TOOLS_EVENT))}>
      <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
        <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {label}
    </button>
  );
}

const CommandDialog = lazy(() => import("./CommandDialog.tsx"));

/** Header command search: Ctrl/Cmd+K opens a dialog that searches tools and their FAQ. The dialog loads on first use. */
export function SearchButton({
  label,
  short,
  placeholder,
  empty,
  faqLabel,
  locale,
}: {
  label: string;
  short: string;
  placeholder: string;
  empty: string;
  faqLabel: string;
  locale: string;
}) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    document.addEventListener("keydown", onKey);
    window.addEventListener(SEARCH_EVENT, onOpen);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener(SEARCH_EVENT, onOpen);
    };
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    btn.current?.focus();
  }, []);
  return (
    <>
      <button ref={btn} type="button" className="du-search-btn" aria-haspopup="dialog" aria-label={label} onClick={() => setOpen(true)}>
        <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="du-search-label">{short}</span>
        <kbd>Ctrl K</kbd>
      </button>
      {open && (
        <Suspense fallback={null}>
          <CommandDialog onClose={close} placeholder={placeholder} empty={empty} faqLabel={faqLabel} locale={locale} />
        </Suspense>
      )}
    </>
  );
}

/** Sidebar tool list: filter box, the sliding yellow caret on the active row, drawer on mobile, icon rail on desktop. */
export function SideNav({
  groups,
  strings,
}: {
  groups: SideGroup[];
  strings: { filter: string; filterHint: string; noMatch: string; collapse: string; expand: string; tools: string };
}) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [rail, setRail] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const filterRef = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLElement>(null);

  const norm = (p: string) => (p.endsWith("/") ? p : `${p}/`);
  const current = norm(pathname);
  const q = query.trim().toLowerCase();
  const visible = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => !q || i.name.toLowerCase().includes(q)) }))
    .filter((g) => g.items.length > 0);

  // Restore the collapsed rail choice.
  useEffect(() => {
    try {
      if (localStorage.getItem(RAIL_KEY) === "1") setRail(true);
    } catch {
      /* storage blocked */
    }
  }, []);

  useEffect(() => {
    navRef.current?.closest(".du-shell")?.classList.toggle("is-rail", rail);
  }, [rail]);

  // Move the caret to the active row (CSS transition slides it; reduced motion makes it jump).
  useIsoLayoutEffect(() => {
    const caret = caretRef.current;
    const box = listRef.current;
    if (!caret || !box) return;
    const active = box.querySelector<HTMLElement>('[aria-current="page"]');
    if (!active || q) {
      caret.hidden = true;
      return;
    }
    caret.hidden = false;
    const top = active.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    caret.style.transform = `translateY(${top}px)`;
    caret.style.height = `${active.offsetHeight}px`;
  }, [current, q, rail]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const toggle = () => {
      setOpen((o) => !o);
      setTimeout(() => filterRef.current?.focus(), 30);
    };
    let pendingG = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      if (e.ctrlKey || e.metaKey || e.altKey || typingTarget(e.target)) return;
      if (e.key === "/") {
        e.preventDefault();
        if (window.matchMedia("(max-width: 1023px)").matches) setOpen(true);
        setRail(false);
        setTimeout(() => filterRef.current?.focus(), 30);
        return;
      }
      if (pendingG && Date.now() - pendingG < 1500) {
        pendingG = 0;
        const hit = groups.flatMap((g) => g.items).find((i) => i.key === e.key.toLowerCase());
        if (hit) {
          e.preventDefault();
          router.push(hit.href);
        }
        return;
      }
      if (e.key === "g") pendingG = Date.now();
    };
    window.addEventListener(TOOLS_EVENT, toggle);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(TOOLS_EVENT, toggle);
      document.removeEventListener("keydown", onKey);
    };
  }, [groups, router]);

  const toggleRail = () => {
    const next = !rail;
    setRail(next);
    try {
      localStorage.setItem(RAIL_KEY, next ? "1" : "0");
    } catch {
      /* storage blocked */
    }
  };

  return (
    <>
      <div className={open ? "du-scrim is-open" : "du-scrim"} onClick={() => setOpen(false)} aria-hidden="true" />
      <nav ref={navRef} className={open ? "du-side is-open" : "du-side"} aria-label={strings.tools}>
        <label className="du-side-filter">
          <span className="tk-sr-only">{strings.filter}</span>
          <input
            ref={filterRef}
            type="search"
            value={query}
            placeholder={strings.filter}
            title={strings.filterHint}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const first = visible[0]?.items[0];
                if (first) router.push(first.href);
              }
              if (e.key === "Escape") setQuery("");
            }}
          />
        </label>
        <div ref={listRef} style={{ position: "relative" }}>
          <span ref={caretRef} className="du-caret" aria-hidden="true" hidden />
          {visible.map((g) => (
            <div key={g.label} className="du-side-group">
              <p className="du-side-label">{g.label}</p>
              <ul>
                {g.items.map((i) => (
                  <li key={i.href}>
                    <Link href={i.href} className="du-side-link" aria-current={norm(i.href) === current ? "page" : undefined} title={rail ? i.name : undefined}>
                      <span className="du-side-abbr" aria-hidden="true">
                        {i.abbr}
                      </span>
                      <span className="du-side-name">{i.name}</span>
                      {i.key && <kbd aria-label={`g then ${i.key}`}>{i.key}</kbd>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {visible.length === 0 && <p className="du-side-empty">{strings.noMatch}</p>}
        </div>
        <button type="button" className="du-rail-toggle" onClick={toggleRail} aria-pressed={rail}>
          <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true" style={{ transform: rail ? "scaleX(-1)" : undefined }}>
            <path d="M12 5l-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="du-rail-text">{rail ? strings.expand : strings.collapse}</span>
          {rail && <span className="tk-sr-only">{strings.expand}</span>}
        </button>
      </nav>
    </>
  );
}

const LANG_LABELS: Record<string, string> = {
  en: "English",
  es: "Español",
  pt: "Português",
  fr: "Français",
  de: "Deutsch",
  ru: "Русский",
  ar: "العربية",
  ur: "اردو",
  hi: "हिन्दी",
  id: "Bahasa Indonesia",
  zh: "简体中文",
};

/** Language menu: a native <details> list whose links point at the same page in each published locale. */
export function LangMenu({ locales, current, label }: { locales: string[]; current: string; label: string }) {
  const pathname = usePathname() ?? "/";
  const parts = pathname.split("/").filter(Boolean);
  const rest = parts[0] && locales.includes(parts[0]) && parts[0] !== "en" ? parts.slice(1) : parts;
  const hrefFor = (code: string) => {
    const tail = rest.length ? `${rest.join("/")}/` : "";
    return code === "en" ? `/${tail}` : `/${code}/${tail}`;
  };
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.open = false;
  }, [pathname]);
  return (
    <details ref={ref} className="du-lang">
      <summary aria-label={`${label}: ${LANG_LABELS[current] ?? current}`}>{current}</summary>
      <ul>
        {locales.map((code) => (
          <li key={code}>
            <a href={hrefFor(code)} hrefLang={code} lang={code} aria-current={code === current ? "true" : undefined}>
              {LANG_LABELS[code] ?? code}
              <small>{code}</small>
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
