import { connection } from "next/server";
import { getCart } from "@/lib/cart";

/** The number of items in the cart, for the header's bag link. */
export async function CartCount() {
  // Outside the try: prerendering stops here, which is not a failure.
  await connection();

  let count = 0;
  try {
    ({ count } = await getCart());
  } catch (error) {
    // The header is on every page, so it must not fail with the database.
    console.error("Could not read the cart for the header", error);
  }
  if (count === 0) return null;

  return (
    <>
      <span className="sr-only">
        , {count} {count === 1 ? "item" : "items"}
      </span>
      <span
        aria-hidden="true"
        className="absolute top-1 right-0.5 min-w-4 rounded-full bg-ink px-1 text-center text-micro text-canvas"
      >
        {count > 99 ? "99+" : count}
      </span>
    </>
  );
}
