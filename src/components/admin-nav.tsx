"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  { href: "/admin/products", label: "Products" },
  { href: "/admin/orders", label: "Orders" },
];

export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin" className="tabs">
      {sections.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={
            pathname === href
              ? "page"
              : pathname.startsWith(`${href}/`)
                ? "true"
                : undefined
          }
          className="focus-visible:-outline-offset-2"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
