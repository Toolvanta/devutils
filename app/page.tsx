import type { Metadata } from "next";
import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { HomeDirectory } from "#shared/ui/HomeDirectory";
import { en } from "../messages/en";
import { site } from "../site.config";

const SLUG = "";
const base = pageMetadata(site, SLUG);
// The home page lists every tool, so it stays indexable even while the git tool on it is being built.
export const metadata: Metadata = { ...base, robots: undefined };

export default function Page() {
  return (
    <ToolPage site={site} slug={SLUG} belowTool={<div className="tk-wrap"><HomeDirectory site={site} t={en} /></div>}>
      <p className="tk-muted">The git command finder is being built. Pick a utility from the list below.</p>
    </ToolPage>
  );
}
