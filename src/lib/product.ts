export type Photo = {
  src: string;
  alt: string;
  /** CSS object-position, for when the default center crop loses the subject. */
  position?: string;
  /** Enlarges part of the photo; `origin` is the CSS transform-origin. */
  closeUp?: { scale: number; origin: string };
};

const priceFormat = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  // Whole euros show no decimals; anything else shows its cents.
  trailingZeroDisplay: "stripIfInteger",
});

export function formatPrice(priceCents: number) {
  return priceFormat.format(priceCents / 100);
}

const LOW_STOCK = 3;

export function getStockLabel(stock: number) {
  if (stock <= 0) return "Sold out";
  if (stock <= LOW_STOCK) return `Only ${stock} left`;
  return "In stock";
}
