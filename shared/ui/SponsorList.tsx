import Link from "next/link";
import { SPONSOR_SLOTS, SPONSORS } from "#shared/core";
import { SponsorOutboundLink } from "./SponsorLink.tsx";

/** 5-slot sponsor list rendered on the server: sticky column beside the tool on wide screens, under it on small ones. */
export function SponsorList({
  heading = "Sponsors",
  cta = "Sponsor",
  placeholderText = "Your brand here",
  placeholderSubtext = "Reach developers who use these tools",
  sponsorsHref = "/sponsors/",
}: {
  heading?: string;
  cta?: string;
  placeholderText?: string;
  placeholderSubtext?: string;
  sponsorsHref?: string;
}) {
  const slots = Array.from({ length: SPONSOR_SLOTS }, (_, i) => SPONSORS[i] ?? null);
  return (
    <aside className="tk-sponsors" aria-labelledby="tk-sponsors-heading">
      <div className="tk-sponsors-head">
        <h2 id="tk-sponsors-heading">{heading}</h2>
        <Link href={sponsorsHref} className="tk-sponsors-cta">
          {cta}
        </Link>
      </div>
      <ul className="tk-sponsor-items">
        {slots.map((s, idx) =>
          s ? (
            <li key={s.name} className="tk-sponsor-item is-active">
              <SponsorOutboundLink href={s.url} sponsorName={s.name}>
                {s.logo && <img src={s.logo} alt={`${s.name} logo`} width={s.width ?? 28} height={s.height ?? 28} loading="lazy" />}
                <span className="tk-sponsor-copy">
                  <strong>{s.name}</strong>
                  {s.tagline && <small>{s.tagline}</small>}
                </span>
              </SponsorOutboundLink>
            </li>
          ) : (
            <li key={`slot-${idx}`} className="tk-sponsor-item is-open">
              <Link href={sponsorsHref}>
                <span className="tk-sponsor-copy">
                  <strong>{placeholderText}</strong>
                  <small>{placeholderSubtext}</small>
                </span>
              </Link>
            </li>
          ),
        )}
      </ul>
    </aside>
  );
}
