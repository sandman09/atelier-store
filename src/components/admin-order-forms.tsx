"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  approveOrder,
  markShipped,
  saveAdminNote,
  undoShipment,
  updateTracking,
} from "@/lib/admin-order-actions";
import {
  CARRIER_MAX,
  NOTE_MAX,
  TRACKING_NUMBER_MAX,
} from "@/lib/admin-order-limits";
import { fieldClass } from "./field-class";

/*
 * Fields hold a draft only while it differs from what is saved. A failed save
 * keeps the draft; a successful one drops it and shows the refreshed order.
 */

type Message = { text: string; failed: boolean };

function useSave() {
  const [message, setMessage] = useState<Message>();
  const [pending, startTransition] = useTransition();
  const visible = useRef(false);

  // Pages are hidden rather than unmounted on navigation, which runs this
  // cleanup, so an old message is not there on return.
  useEffect(() => {
    visible.current = true;
    return () => {
      visible.current = false;
      setMessage(undefined);
    };
  }, []);

  function save(
    action: () => Promise<{ error?: string }>,
    success: string,
    onSaved: () => void,
  ) {
    if (pending) return;
    setMessage(undefined);
    startTransition(async () => {
      let error: string | undefined;
      try {
        error = (await action()).error;
      } catch {
        error = "Something went wrong. Reload the page to see what was saved.";
      }
      startTransition(() => {
        if (!error) onSaved();
        if (visible.current) {
          setMessage({ text: error ?? success, failed: Boolean(error) });
        }
      });
    });
  }

  return { message, pending, save };
}

function SaveMessage({
  message,
  ref,
}: {
  message?: Message;
  /** Only needed to move focus here. */
  ref?: React.Ref<HTMLParagraphElement>;
}) {
  return (
    <p
      ref={ref}
      tabIndex={ref ? -1 : undefined}
      role="status"
      className={`text-caption ${message?.failed ? "text-danger" : ""}`}
    >
      {message?.text}
    </p>
  );
}

type ReviewFormProps = {
  orderId: string;
  /** Null when the order is not in review. */
  review: { canApprove: boolean; takesStock: boolean } | null;
  /** What to know before approving. */
  children: React.ReactNode;
};

/**
 * Render it for every order: it stays after the order leaves review, to report
 * the result and keep focus.
 */
export function ReviewForm({ orderId, review, children }: ReviewFormProps) {
  const { message, pending, save } = useSave();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const messageRef = useRef<HTMLParagraphElement>(null);

  function handleApprove() {
    if (pending || !review) return;
    if (
      !window.confirm(
        `Have you compared the payment at Stripe with this order? Approving marks it as paid${
          review.takesStock ? ", takes its stock again" : ""
        } and can’t be undone here.`,
      )
    ) {
      return;
    }
    save(
      async () => {
        const result = await approveOrder(orderId);
        // The button goes if the order has left review, whoever approved it.
        // Body: it has gone already, or the browser never focused it.
        const active = document.activeElement;
        if (active === buttonRef.current || active === document.body) {
          messageRef.current?.focus();
        }
        return result;
      },
      "Order approved. It can now be shipped.",
      () => {},
    );
  }

  return (
    <section
      aria-busy={pending}
      className={review || message ? "mb-stack border border-ink p-4" : ""}
    >
      {review && (
        <div className="mb-4">
          <h2 className="text-heading">Needs review: do not ship</h2>
          {children}
        </div>
      )}
      <SaveMessage ref={messageRef} message={message} />
      {review?.canApprove && (
        <button
          ref={buttonRef}
          type="button"
          onClick={handleApprove}
          aria-disabled={pending}
          className="btn btn-primary mt-4"
        >
          Approve order
        </button>
      )}
    </section>
  );
}

type ShippingFormProps = {
  orderId: string;
  /** Formatted date, or null while the order is still to be shipped. */
  shippedOn: string | null;
  carrier: string;
  trackingNumber: string;
};

/** Only for paid orders. */
export function ShippingForm({
  orderId,
  shippedOn,
  carrier: savedCarrier,
  trackingNumber: savedTrackingNumber,
}: ShippingFormProps) {
  const [carrierDraft, setCarrierDraft] = useState<string>();
  const [trackingDraft, setTrackingDraft] = useState<string>();
  const { message, pending, save } = useSave();
  const statusRef = useRef<HTMLParagraphElement>(null);

  const carrier = carrierDraft ?? savedCarrier;
  const trackingNumber = trackingDraft ?? savedTrackingNumber;

  function clearDrafts() {
    setCarrierDraft(undefined);
    setTrackingDraft(undefined);
  }

  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (shippedOn) {
      save(
        () => updateTracking(orderId, carrier, trackingNumber),
        "Tracking details saved.",
        clearDrafts,
      );
    } else {
      save(
        () => markShipped(orderId, carrier, trackingNumber),
        "Marked as shipped.",
        clearDrafts,
      );
    }
  }

  function handleUndo() {
    if (pending) return;
    if (
      !window.confirm(
        "Mark this order as not shipped? Its carrier and tracking number will be removed.",
      )
    ) {
      return;
    }
    save(
      () => undoShipment(orderId),
      "Marked as not shipped.",
      () => {
        clearDrafts();
        // The button that had focus is about to go.
        statusRef.current?.focus();
      },
    );
  }

  return (
    // POST keeps the values out of the URL if this submits before hydration.
    <form
      method="post"
      onSubmit={handleSubmit}
      aria-busy={pending}
      className="mt-2 grid gap-6"
    >
      <p ref={statusRef} tabIndex={-1} className="text-muted">
        {shippedOn ? `Shipped on ${shippedOn}` : "Ready to ship"}
      </p>
      <label className="text-caption">
        Carrier (optional)
        <input
          value={carrier}
          onChange={(event) => setCarrierDraft(event.target.value)}
          readOnly={pending}
          maxLength={CARRIER_MAX}
          autoComplete="off"
          className={fieldClass}
        />
      </label>
      <label className="text-caption">
        Tracking number (optional)
        <input
          value={trackingNumber}
          onChange={(event) => setTrackingDraft(event.target.value)}
          readOnly={pending}
          maxLength={TRACKING_NUMBER_MAX}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className={fieldClass}
        />
      </label>
      <p className="text-caption text-muted">
        For your records only. Customers don’t see this and aren’t emailed.
      </p>
      <SaveMessage message={message} />
      <div className="flex flex-wrap items-center gap-6">
        {/* aria-disabled while pending, because disabled would drop focus. */}
        <button
          type="submit"
          aria-disabled={pending}
          className="btn btn-primary"
        >
          {shippedOn ? "Save tracking" : "Mark as shipped"}
        </button>
        {shippedOn && (
          <button
            type="button"
            onClick={handleUndo}
            aria-disabled={pending}
            className="link min-h-11 cursor-pointer text-caption"
          >
            Undo shipment
          </button>
        )}
      </div>
    </form>
  );
}

export function AdminNoteForm({
  orderId,
  note: savedNote,
}: {
  orderId: string;
  note: string;
}) {
  const [draft, setDraft] = useState<string>();
  const { message, pending, save } = useSave();
  const note = draft ?? savedNote;

  function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    save(
      () => saveAdminNote(orderId, note),
      "Note saved.",
      () => setDraft(undefined),
    );
  }

  return (
    <form
      method="post"
      onSubmit={handleSubmit}
      aria-busy={pending}
      className="mt-2 grid gap-4"
    >
      <label className="text-caption">
        Only you can see this
        <textarea
          value={note}
          onChange={(event) => setDraft(event.target.value)}
          readOnly={pending}
          maxLength={NOTE_MAX}
          rows={4}
          // iOS zooms in on fields with text under 16px.
          className="mt-2 block w-full rounded-control border border-line-strong px-4 py-3 text-base md:text-body"
        />
      </label>
      <SaveMessage message={message} />
      <div>
        <button
          type="submit"
          aria-disabled={pending}
          className="btn btn-secondary"
        >
          Save note
        </button>
      </div>
    </form>
  );
}
