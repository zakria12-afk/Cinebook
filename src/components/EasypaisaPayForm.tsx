"use client";

import { useActionState } from "react";
import {
  submitEasypaisaPaymentAction,
  type ActionState,
} from "@/app/actions";

type Props = {
  pendingId: string;
  account: string;
  totalPkr: number;
  amountLabel: string;
  movieTitle: string;
  showLabel: string;
  seats: string[];
  phone: string;
  waSent?: boolean;
};

export function EasypaisaPayForm({
  pendingId,
  account,
  totalPkr,
  amountLabel,
  movieTitle,
  showLabel,
  seats,
  phone,
  waSent,
}: Props) {
  const [state, action, pending] = useActionState(
    submitEasypaisaPaymentAction,
    {} as ActionState,
  );

  return (
    <div className="mx-auto w-full max-w-md px-5 py-28">
      <p className="text-sm uppercase tracking-[0.25em] text-amber">Payment</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">Easypaisa</h1>
      <p className="mt-3 text-muted">
        Pay <span className="text-fg font-medium">{amountLabel}</span> to
        complete your ticket. Money is received on Easypaisa{" "}
        <span className="text-fg font-medium">{account}</span>.
      </p>

      <div className="mt-6 space-y-1 border-y border-line py-4 text-sm">
        <p>
          <span className="text-muted">Movie: </span>
          {movieTitle}
        </p>
        <p>
          <span className="text-muted">Show: </span>
          {showLabel}
        </p>
        <p>
          <span className="text-muted">Seats: </span>
          {seats.join(", ")}
        </p>
        <p>
          <span className="text-muted">WhatsApp: </span>
          {phone}
        </p>
        <p>
          <span className="text-muted">Amount (PKR): </span>
          <span className="font-medium text-amber">Rs {totalPkr}</span>
        </p>
      </div>

      <div className="mt-6 rounded border border-amber/40 bg-amber/10 px-4 py-4 text-sm">
        <p className="font-medium text-amber">How to pay</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
          <li>Open Easypaisa / JazzCash / your bank app</li>
          <li>
            Send <strong className="text-fg">Rs {totalPkr}</strong> to{" "}
            <strong className="text-fg">{account}</strong>
          </li>
          <li>Copy the Transaction ID from the receipt</li>
          <li>Paste it below to confirm your ticket</li>
        </ol>
      </div>

      {waSent ? (
        <p className="mt-4 rounded border border-success/40 bg-success/10 px-3 py-2 text-sm text-success">
          Payment instructions were sent on WhatsApp to {phone}.
        </p>
      ) : (
        <p className="mt-4 rounded border border-line px-3 py-2 text-sm text-muted">
          Follow the amount on this page (Rs {totalPkr}). WhatsApp delivery
          depends on the linked bot.
        </p>
      )}

      <form action={action} className="mt-8">
        <input type="hidden" name="pendingId" value={pendingId} />
        {state.error && (
          <p className="mb-4 rounded border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
            {state.error}
          </p>
        )}
        <div className="field">
          <label className="label" htmlFor="transactionId">
            Easypaisa Transaction ID
          </label>
          <input
            id="transactionId"
            name="transactionId"
            required
            minLength={5}
            className="input"
            placeholder="e.g. 123456789012"
            disabled={pending}
            autoComplete="off"
          />
        </div>
        <button
          type="submit"
          disabled={pending}
          className="btn btn-primary mt-2 w-full"
        >
          {pending ? "Confirming…" : "I paid — confirm ticket"}
        </button>
      </form>
    </div>
  );
}
