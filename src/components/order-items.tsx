import { formatPrice } from "@/lib/product";

type OrderItemsProps = {
  items: {
    productId: number;
    name: string;
    detail: string;
    unitPriceCents: number;
    quantity: number;
  }[];
  totalCents: number;
};

/** What an order contains, at the prices it was placed with. */
export function OrderItems({ items, totalCents }: OrderItemsProps) {
  return (
    <>
      <ul className="border-t">
        {items.map((item) => (
          <li
            key={item.productId}
            className="flex justify-between gap-4 border-b py-4"
          >
            <div>
              <p className="text-heading">{item.name}</p>
              <p className="text-muted">{item.detail}</p>
              <p className="mt-1 text-caption text-muted">
                Quantity {item.quantity}
              </p>
            </div>
            <p className="text-heading">
              {formatPrice(item.unitPriceCents * item.quantity)}
            </p>
          </li>
        ))}
      </ul>
      <dl className="flex items-baseline justify-between gap-4 py-4 text-title">
        <dt>Total</dt>
        <dd>{formatPrice(totalCents)}</dd>
      </dl>
    </>
  );
}
