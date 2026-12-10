import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";
import { Tool } from "./Tool";

const SLUG = "jwt-decoder-with-expiry-check";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage site={site} slug={SLUG}>
      <Tool />
    </ToolPage>
  );
}
