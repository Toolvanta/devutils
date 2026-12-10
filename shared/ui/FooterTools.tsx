import Link from "next/link";
import type { SideGroup } from "./Shell.client.tsx";

export function FooterTools({ title, groups }: { title: string; groups: SideGroup[] }) {
  const items = groups.flatMap((g) => g.items).slice(0, 10);
  return (
    <div>
      <p className="tk-footer-title">{title}</p>
      <ul>
        {items.map((i) => (
          <li key={i.href}>
            <Link href={i.href}>{i.name}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
