import { pageMetadata } from "#shared/seo";
import { ToolPage } from "#shared/ui";
import { site } from "../../site.config";

const SLUG = "phone-number-list-formatter";
export const metadata = pageMetadata(site, SLUG);

export default function Page() {
  return (
    <ToolPage site={site} slug={SLUG}>
      <p className="tk-muted">
        Coming soon. Build this tool in app/phone-number-list-formatter/page.tsx, then set ready: true for it in site.config.ts.
      </p>
    </ToolPage>
  );
}
