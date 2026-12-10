import Link from "next/link";
import type { ReactNode } from "react";
import { OWNER } from "#shared/core";
import { liveTools, localizedPath, relatedProjects, type SiteConfig } from "#shared/seo";
import type { Messages } from "../../messages/en.ts";
import { FooterTools } from "./FooterTools.tsx";
import { LangMenu, SearchButton, SideNav, ToolsButton, type SideGroup } from "./Shell.client.tsx";

const href = (slug: string, locale?: string) => localizedPath(slug, locale);

/** Visible tools: unfinished tools show while developing, never on the live site. */
export function visibleTools(site: SiteConfig) {
  return process.env.NODE_ENV === "production" ? liveTools(site) : site.tools;
}

/** Sidebar groups (labels are message keys in site.config.ts navGroups). */
export function sideGroups(site: SiteConfig, t: Messages, locale: string, names?: Record<string, string>): SideGroup[] {
  const bySlug = new Map(visibleTools(site).map((tool) => [tool.slug, tool]));
  return (site.navGroups ?? [])
    .map((g) => ({
      label: (t.shell as Record<string, string>)[g.label] ?? g.label,
      items: g.slugs
        .map((s) => bySlug.get(s))
        .filter((tool): tool is NonNullable<typeof tool> => Boolean(tool))
        .map((tool) => {
          const name = names?.[tool.slug] ?? tool.name;
          return {
            href: href(tool.slug, locale),
            name,
            key: tool.shortcut,
            abbr: (tool.shortcut ?? name.charAt(0)).toUpperCase(),
          };
        }),
    }))
    .filter((g) => g.items.length > 0);
}

/** Header bar, left sidebar and footer for every page ("Graphite Multitool" sidebar archetype). */
export function SiteLayout({
  site,
  children,
  t,
  locale = "en",
  locales = [],
  names,
}: {
  site: SiteConfig;
  children: ReactNode;
  t: Messages;
  locale?: string;
  /** Published locales including "en"; the language menu shows when there is more than one. */
  locales?: string[];
  /** Localised tool names by slug. */
  names?: Record<string, string>;
}) {
  const groups = sideGroups(site, t, locale, names);
  const ext = site.extendedPages;
  const sisters = relatedProjects(site, 4);
  return (
    <>
      <a className="tk-skip" href="#main">
        {t.shell.skip}
      </a>
      <header className="du-bar">
        <div className="du-bar-row">
          <ToolsButton label={t.shell.tools} />
          <Link href={href("", locale)} className="du-logo" aria-label={t.shell.home}>
            <img src="/brand/logo-header.svg" alt="" width={28} height={28} />
            <span>{site.shortName ?? site.name}</span>
          </Link>
          <div className="du-bar-search">
            <SearchButton
              label={t.shell.search}
              short={t.shell.search}
              placeholder={t.shell.searchPlaceholder}
              empty={t.shell.searchEmpty}
              faqLabel={t.shell.searchFaq}
              locale={locale}
            />
          </div>
          <div className="du-bar-end">{locales.length > 1 && <LangMenu locales={locales} current={locale} label={t.shell.language} />}</div>
        </div>
      </header>

      <div className="du-shell">
        <SideNav
          groups={groups}
          strings={{
            filter: t.shell.filter,
            filterHint: t.shell.filterHint,
            noMatch: t.shell.noMatch,
            collapse: t.shell.collapse,
            expand: t.shell.expand,
            tools: t.shell.tools,
          }}
        />
        <div style={{ minWidth: 0 }}>
          <main id="main">{children}</main>

          <footer className="tk-footer">
            <div className="tk-wrap">
              <div className="tk-footer-grid">
                <div>
                  <p className="tk-footer-title">{site.shortName ?? site.name}</p>
                  <p>{t.shell.footerTagline}</p>
                  <ul className="tk-footer-owner">
                    <li>
                      <a href={OWNER.links.github} target="_blank" rel="me noopener">
                        GitHub
                      </a>
                    </li>
                    <li>
                      <a href={OWNER.links.linkedin} target="_blank" rel="me noopener">
                        LinkedIn
                      </a>
                    </li>
                    <li>
                      <a href={OWNER.links.portfolio} target="_blank" rel="me noopener">
                        Portfolio
                      </a>
                    </li>
                  </ul>
                </div>
                <FooterTools title={t.shell.footerTools} groups={groups} />
                <div>
                  <p className="tk-footer-title">{t.shell.footerMore}</p>
                  <ul>
                    {sisters.map((s) => (
                      <li key={s.domain}>
                        <a href={s.url}>{s.name}</a>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="tk-footer-title">{t.shell.footerPrivacy}</p>
                  <p>{t.shell.footerPrivacyText}</p>
                </div>
              </div>
              {ext && (
                <nav aria-label="Site links" className="tk-footer-links">
                  {ext.about && <Link href={href("about", locale)}>{t.shell.about}</Link>}
                  {ext.contact && <Link href={href("contact", locale)}>{t.shell.contact}</Link>}
                  {ext.blog && <Link href={href("blog", locale)}>{t.shell.blog}</Link>}
                  {ext.sponsors && <Link href={href("sponsors", locale)}>{t.shell.sponsors}</Link>}
                  {ext.legal && (
                    <>
                      <Link href={href("privacy-policy", locale)}>{t.shell.privacy}</Link>
                      <Link href={href("cookie-policy", locale)}>{t.shell.cookies}</Link>
                      <Link href={href("terms", locale)}>{t.shell.terms}</Link>
                      {ext.disclaimer && <Link href={href("disclaimer", locale)}>{t.shell.disclaimer}</Link>}
                    </>
                  )}
                </nav>
              )}
              <p className="tk-footer-bottom">
                © {new Date().getFullYear()} {site.name}. {t.shell.builtBy} {OWNER.name}.
              </p>
            </div>
          </footer>
        </div>
      </div>
    </>
  );
}
