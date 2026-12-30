import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DeliveryAddress } from "@/components/delivery-address";
import { OrderItems } from "@/components/order-items";
import { RefreshWhilePending } from "@/components/refresh-while-pending";
import { getOrder, getOrderItems } from "@/lib/orders";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false },
};

type OrderPageProps = PageProps<"/account/orders/[id]">;

const messages = {
  pending: {
    title: "Confirming your payment",
    text: "This usually takes a few seconds. You don’t need to pay again.",
  },
  processing: {
    title: "Your payment is processing",
    text: "We’ll prepare your order once your bank confirms the payment.",
  },
  paid: {
    title: "Thank you for your order",
    text: "Your payment was successful.",
  },
  failed: {
    title: "Your payment didn’t go through",
    text: "This order was canceled. You can order again from the store.",
  },
  canceled: {
    title: "This order was canceled",
    text: "No payment was taken.",
  },
  review: {
    title: "We’re checking your order",
    text: "We received a payment and are checking it against your order. You don’t need to pay again.",
  },
};

export default function OrderPage({ params }: OrderPageProps) {
  return (
    <main id="content" className="container-text min-h-svh flex-1 py-section">
      <Suspense
        fallback={
          <p role="status" className="text-muted">
            Loading your order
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
  const user = await requireUser(`/account/orders/${id}`);
  const order = await getOrder(id, user.id);
  if (!order) notFound();

  const items = await getOrderItems(order.id);
  const { title, text } = messages[order.paymentStatus];
  const address = order.shippingAddress;

  return (
    <>
      {order.paymentStatus === "pending" && <RefreshWhilePending />}
      <div role="status" className="mb-stack">
        <h1 className="text-title">{title}</h1>
        <p className="mt-2 text-muted">{text}</p>
      </div>
      <p className="mb-4 text-caption wrap-anywhere text-muted">
        Order {order.id}
      </p>
      <OrderItems items={items} totalCents={order.totalCents} />
      {address && (
        <DeliveryAddress name={order.shippingName} address={address} />
      )}
      <Link href="/account" className="link">
        View your account
      </Link>
    </>
  );
}
