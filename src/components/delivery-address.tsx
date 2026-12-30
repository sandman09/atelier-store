import type { ShippingAddress } from "@/db/schema";

/** Where an order goes, as entered at Stripe. */
export function DeliveryAddress({
  name,
  address,
}: {
  name: string | null;
  address: ShippingAddress;
}) {
  return (
    <section className="mb-stack border-t py-4">
      <h2 className="text-heading">Delivery address</h2>
      <address className="mt-2 not-italic wrap-anywhere text-muted">
        {[
          name,
          address.line1,
          address.line2,
          [address.postalCode, address.city].filter(Boolean).join(" "),
          address.country,
        ]
          .filter(Boolean)
          .map((line, i) => (
            <span key={i} className="block">
              {line}
            </span>
          ))}
      </address>
    </section>
  );
}
