import Link from "next/link";
import { Suspense } from "react";
import {
  adminPaymentLabels,
  getAdminOrders,
  getShippingLabel,
  orderListPath,
  parseOrderList,
  type OrderFilter,
} from "@/lib/admin-orders";
import { formatDate } from "@/lib/date";
import { formatPrice } from "@/lib/product";

type OrdersPageProps = PageProps<"/admin/orders">;

const filters: { value: OrderFilter; label: string; empty: string }[] = [
  { value: "all", label: "All", empty: "There are no orders yet." },
  { value: "to-ship", label: "To ship", empty: "Nothing is waiting to ship." },
  { value: "review", label: "Review", empty: "No orders need review." },
];

// No title: it would be sent before the role is checked, and name the area.
export default function OrdersPage({ searchParams }: OrdersPageProps) {
  return (
    <main id="content" className="container-page min-h-svh flex-1 py-section">
      {/* Everything about the area stays inside the check. */}
      <Suspense
        fallback={
          <p role="status" className="text-muted">
            Loading
          </p>
        }
      >
        <OrderList searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function OrderList({
  searchParams,
}: Pick<OrdersPageProps, "searchParams">) {
  const { filter, page } = parseOrderList(await searchParams);
  // Checks for an admin.
  const { orders, hasNext } = await getAdminOrders(filter, page);

  return (
    <>
      <h1 className="text-title">Orders</h1>
      <nav aria-label="Filter orders" className="mt-4 mb-stack flex gap-6">
        {filters.map(({ value, label }) => (
          <Link
            key={value}
            href={orderListPath(value)}
            aria-current={value === filter ? "true" : undefined}
            className="link-quiet py-3 text-caption"
          >
            {label}
          </Link>
        ))}
      </nav>
      {orders.length === 0 ? (
        <p className="text-muted">
          {page > 1
            ? "There are no orders on this page."
            : filters.find(({ value }) => value === filter)?.empty}
        </p>
      ) : (
        // Focusable, so it can be scrolled sideways with the keyboard.
        <div
          role="region"
          aria-label="Orders"
          tabIndex={0}
          className="relative overflow-x-auto border-t focus-visible:-outline-offset-2"
        >
          <table className="w-full text-left whitespace-nowrap">
            <thead className="text-caption text-muted">
              <tr className="border-b">
                <th scope="col" className="py-3 pr-6 font-medium">
                  Order
                </th>
                <th scope="col" className="py-3 pr-6 font-medium">
                  Date
                </th>
                <th scope="col" className="py-3 pr-6 font-medium">
                  Customer
                </th>
                <th scope="col" className="py-3 pr-6 text-right font-medium">
                  Total
                </th>
                <th scope="col" className="py-3 pr-6 font-medium">
                  Payment
                </th>
                <th scope="col" className="py-3 font-medium">
                  Shipping
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const review = order.paymentStatus === "review";
                return (
                  <tr key={order.id} className="border-b">
                    <th scope="row" className="pr-6 font-normal">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        aria-label={`Order ${order.orderNumber}`}
                        className="link inline-block py-3 focus-visible:-outline-offset-2"
                      >
                        {order.orderNumber}
                      </Link>
                    </th>
                    <td className="py-3 pr-6">{formatDate(order.createdAt)}</td>
                    <td className="max-w-60 truncate py-3 pr-6">
                      {order.customerName}
                    </td>
                    <td className="py-3 pr-6 text-right">
                      {formatPrice(order.totalCents)}
                    </td>
                    <td className={`py-3 pr-6 ${review ? "font-semibold" : ""}`}>
                      {adminPaymentLabels[order.paymentStatus]}
                    </td>
                    <td className={`py-3 ${review ? "font-semibold" : ""}`}>
                      {getShippingLabel(order)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {(page > 1 || hasNext) && (
        <nav aria-label="Pages" className="mt-stack flex items-center gap-6">
          {page > 1 && (
            <Link
              href={orderListPath(filter, orders.length > 0 ? page - 1 : 1)}
              className="link py-3"
            >
              {orders.length > 0 ? "Previous" : "First page"}
            </Link>
          )}
          <p className="text-muted">Page {page}</p>
          {hasNext && (
            <Link href={orderListPath(filter, page + 1)} className="link py-3">
              Next
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
