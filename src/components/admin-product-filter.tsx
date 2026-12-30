"use client";

import Form from "next/form";
import { useEffect, useRef } from "react";
import type { ProductStatus } from "@/lib/admin-products";
import { fieldClass } from "./field-class";

export function ProductFilter({
  query,
  status,
}: {
  query: string;
  status: ProductStatus;
}) {
  const search = useRef<HTMLInputElement>(null);
  const select = useRef<HTMLSelectElement>(null);

  // As in SearchForm: match the fields to the URL after navigating.
  useEffect(() => {
    if (search.current) search.current.value = query;
    if (select.current) select.current.value = status;
  }, [query, status]);

  return (
    <Form
      action="/admin/products"
      role="search"
      className="flex flex-wrap items-end gap-4"
    >
      <label className="min-w-48 flex-1 text-caption sm:max-w-xs">
        Name
        <input
          ref={search}
          type="search"
          name="q"
          defaultValue={query}
          maxLength={100}
          autoComplete="off"
          enterKeyHint="search"
          className={fieldClass}
        />
      </label>
      <label className="text-caption">
        Status
        <select
          ref={select}
          name="status"
          defaultValue={status}
          className={fieldClass}
        >
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="archived">Archived</option>
        </select>
      </label>
      <button type="submit" className="btn btn-secondary">
        Show
      </button>
    </Form>
  );
}
