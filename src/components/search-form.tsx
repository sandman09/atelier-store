"use client";

import Form from "next/form";
import { useEffect, useRef } from "react";

export function SearchForm({ query }: { query: string }) {
  const input = useRef<HTMLInputElement>(null);

  // The field keeps what was typed, so match it to the URL after navigating
  // back or following a link. Without a search yet, it is ready to type in.
  useEffect(() => {
    if (!input.current) return;
    input.current.value = query;
    if (!query) input.current.focus({ preventScroll: true });
  }, [query]);

  return (
    <Form action="/search" role="search" className="flex max-w-text gap-2">
      <input
        ref={input}
        type="search"
        name="q"
        defaultValue={query}
        maxLength={100}
        required
        autoComplete="off"
        enterKeyHint="search"
        aria-label="Search products"
        placeholder="Try “black leather”"
        // iOS zooms in on fields with text under 16px.
        className="h-control min-w-0 flex-1 rounded-control border border-line-strong px-4 text-base placeholder:text-muted md:text-body"
      />
      <button type="submit" className="btn btn-primary">
        Search
      </button>
    </Form>
  );
}
