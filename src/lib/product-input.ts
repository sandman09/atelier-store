import type { products } from "@/db/schema";
import { unsplash } from "./campaigns";
import type { Photo } from "./product";

/*
 * Reads and checks the admin product form. Pure, so the form can use parts of
 * it for previews; only the server's answer counts.
 */

type HomeSection = NonNullable<(typeof products.$inferSelect)["homeSection"]>;

export const homeSectionLabels: Record<HomeSection, string> = {
  new_in: "New in",
  leather: "Leather",
  menswear: "Menswear",
};

/** Messages by field name. */
export type FieldErrors = Record<string, string>;

/** Names of one view's fields. The key only ties them together. */
export function viewFields(key: string) {
  return { src: `viewSrc-${key}`, alt: `viewAlt-${key}` };
}

/** Most units one stock change can add or remove, to catch typing mistakes. */
export const MAX_STOCK_CHANGE = 1000;

const MAX_INTEGER = 2 ** 31 - 1; // Postgres integer
const SLUG_LENGTH = 80;

/** The fields that can be changed at any time. Stock is never one of them. */
export function parseProduct(data: FormData) {
  const errors: FieldErrors = {};

  function line(name: string, label: string, max: number) {
    const value = read(data, name).replace(/\s+/g, " ");
    if (!value) errors[name] = `Enter ${label}.`;
    else if (value.length > max) {
      errors[name] = `Use at most ${max} characters.`;
    }
    return value;
  }

  function photo(srcName: string, altName: string): Photo {
    const src = normalizePhotoUrl(read(data, srcName));
    if (!src) {
      errors[srcName] =
        "Enter the address of the image itself, starting with https://images.unsplash.com/photo-";
    }
    return { src: src ?? "", alt: line(altName, "a description", 300) };
  }

  const description = read(data, "description");
  if (!description) errors.description = "Enter a description.";
  else if (description.length > 2000) {
    errors.description = "Use at most 2000 characters.";
  }

  const categoryId = parseInteger(read(data, "categoryId"));
  if (!categoryId) errors.categoryId = "Choose a category.";

  const priceCents = parsePrice(read(data, "price"));
  if (!priceCents) {
    errors.price =
      "Enter a price above zero, such as 1450 or 1450,50, without a thousands separator.";
  }

  const features = read(data, "features")
    .split(/\r\n|\r|\n/)
    .map((feature) => feature.trim().replace(/\s+/g, " "))
    .filter(Boolean);
  const repeated = findRepeated(features);
  if (repeated) errors.features = `“${repeated}” is listed twice.`;
  else if (features.some((feature) => feature.length > 200)) {
    errors.features = "Use at most 200 characters per line.";
  }

  const section = read(data, "homeSection");
  if (section && !isHomeSection(section)) {
    errors.homeSection = "Choose a homepage row from the list.";
  }

  const sortOrder = parseInteger(read(data, "sortOrder"));
  if (sortOrder === null) errors.sortOrder = "Enter a whole number, 0 or more.";

  const views: Photo[] = [];
  for (const key of data.getAll("view").map(String)) {
    const { src, alt } = viewFields(key);
    // A view that was added but never filled in.
    if (!read(data, src) && !read(data, alt)) continue;
    const view = photo(src, alt);
    if (!errors[alt] && views.some((other) => other.alt === view.alt)) {
      errors[alt] = "Another view has this description. Make each one different.";
    }
    views.push(view);
  }

  return {
    errors,
    values: {
      name: line("name", "a name", 100),
      detail: line("detail", "a short detail", 150),
      description,
      categoryId: categoryId ?? 0,
      priceCents: priceCents ?? 0,
      features,
      isNew: read(data, "isNew") === "on",
      homeSection: isHomeSection(section) ? section : null,
      sortOrder: sortOrder ?? 0,
      photo: photo("photoSrc", "photoAlt"),
      views,
    },
  };
}

/** Everything parseProduct reads, and what is only chosen on creation. */
export function parseNewProduct(data: FormData) {
  const { errors, values } = parseProduct(data);

  const typed = read(data, "slug");
  const slug = typed || slugify(values.name);
  if (!slug && values.name) {
    errors.slug = "This name can’t be turned into an address. Enter one.";
  } else if (typed && (!isSlug(typed) || typed.length > SLUG_LENGTH)) {
    errors.slug = `Use lowercase letters, numbers and single hyphens, at most ${SLUG_LENGTH} characters.`;
  }

  const status = read(data, "status");
  if (status !== "active" && status !== "archived") {
    errors.status = "Choose a status.";
  }

  return { errors, values: { ...values, slug, isActive: status === "active" } };
}

function read(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function isHomeSection(value: string): value is HomeSection {
  return Object.hasOwn(homeSectionLabels, value);
}

function isSlug(value: string) {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value);
}

function findRepeated(values: string[]) {
  return values.find((value, i) => values.indexOf(value) !== i);
}

function parseInteger(text: string) {
  if (!/^\d{1,10}$/.test(text)) return null;
  const value = Number(text);
  return value <= MAX_INTEGER ? value : null;
}

/**
 * Cents from euros typed with a comma or a point, or null. Three digits after
 * the separator could mean thousands, so "1.450" is refused, not guessed. Up to
 * 999999.99, the most Stripe takes.
 */
export function parsePrice(text: string) {
  const match = /^(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  // Whole numbers throughout, so nothing is lost to rounding.
  return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

/** The opposite of parsePrice, for filling in the form. */
export function formatPriceInput(priceCents: number) {
  const cents = String(priceCents % 100).padStart(2, "0");
  return `${Math.floor(priceCents / 100)}.${cents}`;
}

/** An address from a name: "Men’s bouclé coat" becomes "mens-boucle-coat". */
export function slugify(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\p{M}'’]/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, SLUG_LENGTH)
    .replace(/^-|-$/g, "");
}

/** The one form next.config.ts allows for an Unsplash photo, or null. */
export function normalizePhotoUrl(text: string) {
  const match =
    /^https:\/\/images\.unsplash\.com\/photo-([\w-]+)(?:[?#].*)?$/.exec(text.trim());
  return match && unsplash(match[1]);
}

/**
 * Carries over what the form doesn't show, such as the crop, to photos that
 * were already on the product. A replaced photo starts without it.
 */
export function keepFraming(photos: Photo[], stored: Photo[]) {
  const left = [...stored];
  function take(matches: (photo: Photo) => boolean) {
    const i = left.findIndex(matches);
    return i < 0 ? undefined : left.splice(i, 1)[0];
  }

  // The same file can appear twice with different crops, so unchanged photos
  // claim theirs before those with a new description.
  const same = photos.map(({ src, alt }) =>
    take((photo) => photo.src === src && photo.alt === alt),
  );
  return photos.map((photo, i) => ({
    ...(same[i] ?? take(({ src }) => src === photo.src)),
    ...photo,
  }));
}
