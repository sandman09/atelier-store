import Link from "next/link";
import { sections } from "./site-header";

export function SiteFooter() {
  return (
    <footer className="mt-section border-t">
      <div className="container-page flex flex-col gap-stack py-stack lg:flex-row lg:items-baseline lg:justify-between">
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-8 gap-y-3 text-caption md:flex md:flex-wrap">
            {sections.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="link-quiet">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="text-micro text-muted">
          © 2026 Atelier Store. Photography from Unsplash.
        </p>
      </div>
    </footer>
  );
}
