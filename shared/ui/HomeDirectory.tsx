import Link from "next/link";
import { localizedPath, type SiteConfig } from "#shared/seo";
import type { Messages } from "../../messages/en.ts";
import { sideGroups } from "./SiteLayout.tsx";

/** Home: the four tool groups as row lists (name, one-line job, shortcut), then the coming-soon list without links. */
export function HomeDirectory({
  site,
  t,
  locale = "en",
  names,
  jobs,
}: {
  site: SiteConfig;
  t: Messages;
  locale?: string;
  names?: Record<string, string>;
  /** One-line job per slug (localised); defaults to the English H1. */
  jobs?: Record<string, string>;
}) {
  const groups = sideGroups(site, t, locale, names);
  const bySlugHref = new Map(site.tools.map((tool) => [localizedPath(tool.slug, locale), tool]));
  const soon = site.tools.filter((tool) => !tool.ready);
  return (
    <section className="tk-section" aria-labelledby="du-all">
      <header className="tk-section-head">
        <h2 id="du-all">{t.page.toolsHeading}</h2>
      </header>
      <div className="du-groups">
        {groups.map((g) => (
          <div key={g.label} className="du-group">
            <h3>{g.label}</h3>
            <ul className="du-rows">
              {g.items.map((i) => {
                const tool = bySlugHref.get(i.href);
                return (
                  <li key={i.href}>
                    <Link href={i.href} className="du-row">
                      <strong>{i.name}</strong>
                      <span>{(tool && jobs?.[tool.slug]) ?? tool?.intro ?? ""}</span>
                      {i.key && <kbd aria-label={`g then ${i.key}`}>g {i.key}</kbd>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      {process.env.NODE_ENV === "production" && soon.length > 0 && (
        <div className="du-soon tk-section">
          <h3>{t.page.comingSoon}</h3>
          <p>{t.page.comingSoonText}</p>
          <ul>
            {soon.map((tool) => (
              <li key={tool.slug}>{names?.[tool.slug] ?? tool.name}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
