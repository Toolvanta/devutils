import "#shared/ui/styles.css";
import "./tidy-text.css";
import "./datetools.css";
import "./_components/contrast-check/contrast.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { PT_Sans, Unbounded } from "next/font/google";
import { SiteLayout } from "#shared/ui";
import { en } from "../messages/en";
import { site } from "../site.config";

// Self-hosted at build time by next/font: no request to Google at runtime. Only Unbounded is preloaded.
const heading = Unbounded({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["500", "700"],
  variable: "--font-display",
  display: "swap",
  preload: true,
});
const body = PT_Sans({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["400", "700"],
  variable: "--font-body",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  applicationName: site.shortName,
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#64748B" },
    { media: "(prefers-color-scheme: dark)", color: "#121418" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={`${heading.variable} ${body.variable}`}>
      <body>
        <SiteLayout site={site} t={en}>
          {children}
        </SiteLayout>
      </body>
    </html>
  );
}
