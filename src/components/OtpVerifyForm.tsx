"use client";

import { useActionState } from "react";
import {
  resendBookingOtpAction,
  verifyBookingOtpAction,
  type ActionState,
} from "@/app/actions";

type Props = {
  pendingId: string;
  phone: string;
  movieTitle: string;
  showLabel: string;
  seats: string[];
  waStatus?: string;
  resent?: boolean;
  botReady: boolean;
};

export function OtpVerifyForm({
  pendingId,
  phone,
  movieTitle,
  showLabel,
  seats,
  waStatus,
  resent,
  botReady,
}: Props) {
  const [verifyState, verifyAction, verifying] = useActionState(
    verifyBookingOtpAction,
    {} as ActionState,
  );

  return (
    <div className="mx-auto w-full max-w-md px-5 py-28">
      <p className="text-sm uppercase tracking-[0.25em] text-amber">
        Verify booking
      </p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">WhatsApp OTP</h1>
      <p className="mt-3 text-muted">
        Enter the 6-digit code sent to{" "}
        <span className="text-fg">{phone}</span>.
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
      </div>

      {!botReady && (
        <p className="mt-4 rounded border border-amber/40 bg-amber/10 px-3 py-2 text-sm text-amber">
          WhatsApp is not linked yet. Check the server console for your OTP
          (dev mode). Admin: link WhatsApp at{" "}
          <a href="/admin/whatsapp" className="underline text-fg">
            /admin/whatsapp
          </a>
          .
        </p>
      )}

      {botReady && waStatus === "sent" && (
        <p className="mt-4 rounded border border-success/40 bg-success/10 px-3 py-2 text-sm text-success">
          {resent ? "A new OTP was sent on WhatsApp." : "OTP sent on WhatsApp."}
        </p>
      )}

      {botReady && waStatus === "pending" && (
        <p className="mt-4 rounded border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          WhatsApp delivery failed. Tap Resend OTP, or check the server logs.
        </p>
      )}

      <form action={verifyAction} className="mt-8">
        <input type="hidden" name="pendingId" value={pendingId} />
        {verifyState.error && (
          <p className="mb-4 rounded border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
            {verifyState.error}
          </p>
        )}
        <div className="field">
          <label className="label" htmlFor="otp">
            6-digit OTP
          </label>
          <input
            id="otp"
            name="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            className="input text-center text-2xl tracking-[0.4em]"
            placeholder="••••••"
            disabled={verifying}
          />
        </div>
        <button
          type="submit"
          disabled={verifying}
          className="btn btn-primary mt-2 w-full"
        >
          {verifying ? "Verifying…" : "Verify & continue to payment"}
        </button>
      </form>

      <form action={resendBookingOtpAction} className="mt-4">
        <input type="hidden" name="pendingId" value={pendingId} />
        <button type="submit" className="btn btn-ghost w-full text-sm">
          Resend OTP
        </button>
      </form>
    </div>
  );
}
