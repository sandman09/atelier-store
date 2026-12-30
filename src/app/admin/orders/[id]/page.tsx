import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  AdminNoteForm,
  ReviewForm,
  ShippingForm,
} from "@/components/admin-order-forms";
import { DeliveryAddress } from "@/components/delivery-address";
import { OrderItems } from "@/components/order-items";
import {
  adminPaymentLabels,
  getAdminOrder,
  getShippingLabel,
  getStripePaymentUrl,
} from "@/lib/admin-orders";
import { formatDateTime } from "@/lib/date";

type OrderPageProps = PageProps<"/admin/orders/[id]">;

/** Why an order that isn't paid has no shipping form. */
const notShippable = {
  pending: "This order isn’t paid yet, so it can’t be shipped.",
  processing:
    "The payment is still being confirmed, so this order can’t be shipped yet.",
  failed: "The payment failed, so there is nothing to ship.",
  canceled: "This order was canceled, so there is nothing to ship.",
  review: "Do not ship this order while its payment needs review.",
};

// No title: it would be sent before the role is checked, and name the area.
export default function OrderPage({ params }: OrderPageProps) {
  return (
    <main id="content" className="container-text min-h-svh flex-1 py-section">
      {/* Everything about the area stays inside the check. */}
      <Suspense
        fallback={
          <p role="status" className="text-muted">
            Loading
          </p>
        }
      >
        <OrderDetails params={params} />
      </Suspense>
    </main>
  );
}

async function OrderDetails({ params }: Pick<OrderPageProps, "params">) {
  const { id } = await params;
  // Checks for an admin.
  const result = await getAdminOrder(id);
  if (!result) notFound();

  const { order, customer, items } = result;
  const stripeUrl = getStripePaymentUrl(order);
  // The database refuses a paid order without both.
  const canApprove = Boolean(
    order.stripeCheckoutSessionId && order.stripePaymentIntentId,
  );

  return (
    <>
      <Link href="/admin/orders" className="link text-caption">
        All orders
      </Link>
      <div className="mt-4 mb-stack">
        <h1 className="text-title">Order {order.orderNumber}</h1>
        <p className="mt-2 text-muted">
          Placed on {formatDateTime(order.createdAt)}
        </p>
        <p className="mt-1">
          {adminPaymentLabels[order.paymentStatus]}
          {" · "}
          {getShippingLabel(order)}
        </p>
      </div>

      <ReviewForm
        orderId={order.id}
        review={
          order.paymentStatus === "review"
            ? { canApprove, takesStock: order.stockReturnedAt !== null }
            : null
        }
      >
        <p className="mt-2">
          Stripe took a payment that doesn’t match this order, or that arrived
          after the order had ended. Compare the payment at Stripe with the
          order total before doing anything else, and check that it hasn’t been
          refunded.
        </p>
        <p className="mt-2">
          {order.stockReturnedAt
            ? `Its stock was returned on ${formatDateTime(order.stockReturnedAt)}. Approving takes it again.`
            : "Its stock is recorded as still held, so approving won’t change stock. If the order went into review before returned stock was recorded, check the stock by hand."}
        </p>
        {!order.shippingAddress && (
          <p className="mt-2 text-danger">
            There is no delivery address. Get one before you ship this order.
          </p>
        )}
        {!canApprove && (
          <p className="mt-2 text-danger">
            No Stripe payment is recorded, so this order can’t be approved.
          </p>
        )}
      </ReviewForm>

      <OrderItems
        items={items}
        totalCents={order.totalCents}
        breakdown={{
          subtotalCents: order.subtotalCents,
          shippingCents: order.shippingCents,
        }}
      />

      {order.shippingAddress ? (
        <DeliveryAddress
          name={order.shippingName}
          address={order.shippingAddress}
        />
      ) : (
        <section className="mb-stack border-t py-4">
          <h2 className="text-heading">Delivery address</h2>
          <p className="mt-2 text-muted">
            None recorded. It is copied from Stripe when the payment arrives.
          </p>
        </section>
      )}

      <section className="mb-stack border-t py-4">
        <h2 className="text-heading">Customer</h2>
        <dl className="mt-2 grid gap-3 wrap-anywhere">
          <div>
            <dt className="text-caption text-muted">Account name</dt>
            <dd>{customer.name}</dd>
          </div>
          <div>
            <dt className="text-caption text-muted">Email (unverified)</dt>
            <dd>{customer.email}</dd>
          </div>
        </dl>
      </section>

      <section className="mb-stack border-t py-4">
        <h2 className="text-heading">Payment</h2>
        <dl className="mt-2 grid gap-3 wrap-anywhere">
          <div>
            <dt className="text-caption text-muted">Status</dt>
            <dd>{adminPaymentLabels[order.paymentStatus]}</dd>
          </div>
          {order.paidAt && (
            <div>
              <dt className="text-caption text-muted">Paid on</dt>
              <dd>{formatDateTime(order.paidAt)}</dd>
            </div>
          )}
          <div>
            <dt className="text-caption text-muted">Stripe payment</dt>
            <dd>
              {stripeUrl ? (
                <>
                  {order.stripePaymentIntentId}
                  <a
                    href={stripeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="link mt-1 block w-fit"
                  >
                    View at Stripe (opens in a new tab)
                  </a>
                </>
              ) : (
                "None recorded"
              )}
            </dd>
          </div>
          <div>
            <dt className="text-caption text-muted">Order reference</dt>
            <dd>{order.id}</dd>
          </div>
        </dl>
      </section>

      <section className="mb-stack border-t py-4">
        <h2 className="text-heading">Shipping</h2>
        {order.paymentStatus === "paid" ? (
          <ShippingForm
            orderId={order.id}
            shippedOn={order.shippedAt && formatDateTime(order.shippedAt)}
            carrier={order.carrier ?? ""}
            trackingNumber={order.trackingNumber ?? ""}
          />
        ) : (
          <p className="mt-2 text-muted">{notShippable[order.paymentStatus]}</p>
        )}
      </section>

      <section className="border-t py-4">
        <h2 className="text-heading">Private note</h2>
        <AdminNoteForm orderId={order.id} note={order.adminNote ?? ""} />
      </section>
    </>
  );
}
