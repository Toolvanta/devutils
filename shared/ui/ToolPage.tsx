import Link from "next/link";
import type { ReactNode } from "react";
import {
  BreadcrumbJsonLd,
  FaqJsonLd,
  HowToJsonLd,
  localizedPath,
  pageUrl,
  relatedProjects,
  relatedToolsFor,
  SiteJsonLd,
  ToolJsonLd,
  type Faq,
  type SiteConfig,
} from "#shared/seo";
import { en, type Messages } from "../../messages/en.ts";
import { SponsorList } from "./SponsorList.tsx";

export type Step = { title: string; text: string };

const href = (slug: string, locale?: string) => localizedPath(slug, locale);

/**
 * One tool page: breadcrumb, H1 and intro, the tool panel with the sponsor column beside it,
 * then How to use, the explainer, FAQ and related tools. Everything except the tool island is HTML at build time.
 */
export function ToolPage({
  site,
  slug = "",
  steps,
  faqs,
  about,
  privacy,
  belowTool,
  locale = "en",
  t = en,
  head,
  names,
  children,
}: {
  site: SiteConfig;
  slug?: string;
  steps?: Step[];
  faqs?: Faq[];
  about?: ReactNode;
  /** One-line note under the tool: what stays in memory, what is saved, nothing uploaded. */
  privacy?: ReactNode;
  belowTool?: ReactNode;
  locale?: string;
  t?: Messages;
  /** Localised H1, intro and name (English comes from site.config.ts). */
  head?: { name?: string; h1?: string; intro?: string; description?: string };
  /** Localised tool names by slug, for related links. */
  names?: Record<string, string>;
  children: ReactNode;
}) {
  const tool = site.tools.find((x) => x.slug === slug) ?? site.tools[0];
  const name = head?.name ?? tool.name;
  const heading = head?.h1 ?? tool.h1 ?? tool.name;
  const intro = head?.intro ?? tool.intro ?? tool.description;
  const onlyReady = process.env.NODE_ENV === "production";
  const related = relatedToolsFor(site, slug, 4, onlyReady);
  const sisters = relatedProjects(site, 3);

  return (
    <article>
      <ToolJsonLd site={site} slug={slug} locale={locale === "en" ? undefined : locale} />
      {slug && <BreadcrumbJsonLd site={site} slug={slug} locale={locale === "en" ? undefined : locale} />}
      {slug === "" && <SiteJsonLd site={site} locale={locale === "en" ? undefined : locale} />}
      {steps && steps.length > 0 && (
        <HowToJsonLd name={name} description={head?.description ?? tool.description} steps={steps} url={pageUrl(site, slug, locale === "en" ? undefined : locale)} locale={locale === "en" ? undefined : locale} />
      )}
      {faqs && faqs.length > 0 && <FaqJsonLd faqs={faqs} locale={locale === "en" ? undefined : locale} />}

      <div className="du-work">
        <header className="du-head">
          {slug && (
            <nav aria-label="Breadcrumb" className="tk-crumbs">
              <ol>
                <li>
                  <Link href={href("", locale)}>{t.page.breadcrumbHome}</Link>
                </li>
                <li aria-current="page">{name}</li>
              </ol>
            </nav>
          )}
          <h1 className="du-h1">{heading}</h1>
          <p className="du-intro">{intro}</p>
        </header>
        <div style={{ minWidth: 0 }}>
          <section className="tk-tool" aria-label={name}>
            {children}
          </section>
          {privacy && <p className="du-privacy">{privacy}</p>}
        </div>
        <div className="tk-sponsor-rail">
          <SponsorList
            heading={t.page.sponsorsHeading}
            cta={t.page.sponsorCta}
            placeholderText={t.page.sponsorSlot}
            placeholderSubtext={t.page.sponsorSlotSub}
            sponsorsHref={href("sponsors", locale)}
          />
        </div>
      </div>

      {belowTool}

      <div className="tk-wrap">
        {steps && steps.length > 0 && (
          <section className="tk-section" aria-labelledby="tk-steps">
            <header className="tk-section-head">
              <h2 id="tk-steps">{t.page.howTo}</h2>
            </header>
            <ol className="tk-steps">
              {steps.map((s, i) => (
                <li key={s.title}>
                  <span className="tk-step-num">{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {about && <section className="tk-section tk-prose">{about}</section>}

        {faqs && faqs.length > 0 && (
          <section className="tk-section" aria-labelledby="tk-faq">
            <header className="tk-section-head">
              <h2 id="tk-faq">{t.page.faq}</h2>
            </header>
            <div className="tk-faq">
              {faqs.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {(related.length > 0 || sisters.length > 0) && (
          <section className="tk-section" aria-labelledby="tk-related">
            <header className="tk-section-head">
              <h2 id="tk-related">{t.page.related}</h2>
            </header>
            <ul className="du-rows">
              {related.map((r) => (
                <li key={r.slug}>
                  <Link href={href(r.slug, locale)} className="du-row">
                    <strong>{names?.[r.slug] ?? r.name}</strong>
                    <span>{r.h1 ?? r.description}</span>
                  </Link>
                </li>
              ))}
              {sisters.map((s) => (
                <li key={s.domain}>
                  <a href={s.url} className="du-row">
                    <strong>{s.name}</strong>
                    <span>
                      {t.page.moreFromSisters}: {s.domain}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </article>
  );
}
