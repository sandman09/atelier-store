"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const INTERVAL = 3000;
const ATTEMPTS = 10;

/** Reloads the page's data for half a minute, or until this is removed. */
export function RefreshWhilePending() {
  const router = useRouter();

  useEffect(() => {
    let attempts = 0;
    const timer = setInterval(() => {
      router.refresh();
      if (++attempts === ATTEMPTS) clearInterval(timer);
    }, INTERVAL);
    return () => clearInterval(timer);
  }, [router]);

  return null;
}
