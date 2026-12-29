import Link from "next/link";
import { Suspense } from "react";
import { AccountLink } from "./account-link";
import { CartCount } from "./cart-count";

export const sections = [
  { href: "/new-arrivals", label: "New in" },
  { href: "/collections/outerwear", label: "Outerwear" },
  { href: "/collections/knitwear", label: "Knitwear" },
  { href: "/#leather", label: "Leather goods" },
  { href: "/#evening", label: "Evening" },
  { href: "/#menswear", label: "Menswear" },
];

const iconProps = {
  width: 20,
  height: 20,
  viewBox: "0 0 20 20",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.25,
  "aria-hidden": true,
} as const;

export function SiteHeader() {
  return (
    <>
      <a
        href="#content"
        className="btn btn-primary sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-20"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-10 bg-canvas">
        <div className="header-bar">
          <div>
            <Link href="/#menswear" className="link-quiet text-caption">
              Winter tailoring
            </Link>
          </div>
          <Link
            href="/"
            className="text-title tracking-[0.18em] whitespace-nowrap uppercase"
          >
            Atelier Store
          </Link>
          <div className="-mr-3 flex">
            <Link
              href="/search"
              aria-label="Search"
              className="grid size-11 place-items-center"
            >
              <svg {...iconProps}>
                <circle cx="8.75" cy="8.75" r="5.75" />
                <path d="m13 13 4.5 4.5" />
              </svg>
            </Link>
            <AccountLink>
              <svg {...iconProps}>
                <circle cx="10" cy="6.5" r="3.5" />
                <path d="M3 17.5c.5-3.75 3.25-5.5 7-5.5s6.5 1.75 7 5.5" />
              </svg>
            </AccountLink>
            <Link
              href="/bag"
              className="relative grid size-11 place-items-center"
            >
              <svg {...iconProps}>
                <path d="M3.5 6.5h13l.75 11H2.75z" />
                <path d="M7 8.5V5a3 3 0 0 1 6 0v3.5" />
              </svg>
              <span className="sr-only">Shopping bag</span>
              <Suspense fallback={null}>
                <CartCount />
              </Suspense>
            </Link>
          </div>
        </div>
      </header>
      <nav aria-label="Main" className="tabs md:justify-center md:gap-8">
        {sections.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            className="focus-visible:-outline-offset-2"
          >
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
