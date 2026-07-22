"use client";

import { useMemo, useState, useTransition } from "react";
import { requestBookingOtpAction } from "@/app/actions";
import { PhoneInput } from "@/components/PhoneInput";
import { formatMoney } from "@/lib/utils";

type Props = {
  showtimeId: string;
  rows: number;
  cols: number;
  priceCents: number;
  /** Booked + temporarily held seats — cannot be selected */
  takenSeats: string[];
  /** Confirmed bookings only — shown as Reserved */
  reservedSeats?: string[];
  defaultPhone?: string;
  error?: string | null;
};

function label(row: number, col: number) {
  return `${String.fromCharCode(65 + row)}${col + 1}`;
}

export function SeatMap({
  showtimeId,
  rows,
  cols,
  priceCents,
  takenSeats,
  reservedSeats = [],
  defaultPhone = "",
  error,
}: Props) {
  const taken = useMemo(() => new Set(takenSeats), [takenSeats]);
  const reserved = useMemo(() => new Set(reservedSeats), [reservedSeats]);
  const [selected, setSelected] = useState<string[]>([]);
  const [phone, setPhone] = useState(defaultPhone);
  const [pending, startTransition] = useTransition();

  function toggle(seat: string) {
    if (taken.has(seat) || pending) return;
    setSelected((prev) =>
      prev.includes(seat) ? prev.filter((s) => s !== seat) : [...prev, seat],
    );
  }

  const total = selected.length * priceCents;
  const canBook = selected.length > 0 && phone.trim().length >= 8 && !pending;

  return (
    <div className="mx-auto w-full max-w-3xl">
      {error === "taken" && (
        <p className="mb-4 rounded border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          One or more seats were just taken. Please pick again.
        </p>
      )}
      {error === "select" && (
        <p className="mb-4 rounded border border-amber/40 bg-amber/10 px-3 py-2 text-sm text-amber">
          Select at least one seat to continue.
        </p>
      )}
      {error === "phone" && (
        <p className="mb-4 rounded border border-amber/40 bg-amber/10 px-3 py-2 text-sm text-amber">
          Enter a valid WhatsApp number with country code.
        </p>
      )}
      {error === "expired" && (
        <p className="mb-4 rounded border border-amber/40 bg-amber/10 px-3 py-2 text-sm text-amber">
          Your previous OTP expired. Select seats and request a new code.
        </p>
      )}

        <div className="lobby-board relative mx-auto mb-8 overflow-hidden rounded-sm px-4 py-8 md:px-8">
        <div className="mx-auto mb-6 h-2 w-3/4 rounded-b-[100%] bg-gradient-to-b from-amber/55 to-transparent opacity-90" />
        <p className="mb-6 text-center text-xs uppercase tracking-[0.4em] text-muted">
          Screen
        </p>

        <div className="flex flex-col items-center gap-2 overflow-x-auto pb-2">
          {Array.from({ length: rows }, (_, r) => (
            <div key={r} className="flex items-center gap-1.5 sm:gap-2">
              <span className="w-5 text-center text-xs text-muted">
                {String.fromCharCode(65 + r)}
              </span>
              {Array.from({ length: cols }, (_, c) => {
                const seat = label(r, c);
                const isTaken = taken.has(seat);
                const isReserved = reserved.has(seat);
                const isSelected = selected.includes(seat);
                return (
                  <button
                    key={seat}
                    type="button"
                    disabled={isTaken || pending}
                    onClick={() => toggle(seat)}
                    title={
                      isReserved
                        ? `${seat} — Reserved`
                        : isTaken
                          ? `${seat} — Held`
                          : `Seat ${seat}`
                    }
                    aria-label={
                      isReserved
                        ? `Seat ${seat} reserved`
                        : isTaken
                          ? `Seat ${seat} temporarily held`
                          : `Seat ${seat}`
                    }
                    className={`seat-btn h-7 w-7 rounded-t-md text-[10px] font-semibold sm:h-8 sm:w-8 sm:text-xs ${
                      isReserved
                        ? "cursor-not-allowed bg-seat-reserved text-[#1a1408]/70 line-through opacity-90"
                        : isTaken
                          ? "cursor-not-allowed bg-seat-taken text-muted/40"
                          : isSelected
                            ? "bg-seat-selected text-[#1a1408]"
                            : "bg-seat-free text-muted hover:text-fg"
                    }`}
                  >
                    {isReserved ? "×" : c + 1}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-center gap-5 text-sm text-muted">
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-sm bg-seat-free" />{" "}
          Available
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-sm bg-seat-selected" />{" "}
          Selected
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-sm bg-seat-reserved" />{" "}
          Reserved
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-3 rounded-sm bg-seat-taken" />{" "}
          Held (OTP)
        </span>
      </div>

      <form
        action={(fd) => {
          startTransition(() => {
            requestBookingOtpAction(fd);
          });
        }}
        className="border-t border-line pt-6"
      >
        <input type="hidden" name="showtimeId" value={showtimeId} />
        <input type="hidden" name="seats" value={selected.join(",")} />

        <div className="max-w-md">
          <PhoneInput
            name="phone"
            label="WhatsApp number"
            required
            disabled={pending}
            value={phone}
            onChange={setPhone}
            hint="Required. OTP and booking confirmation are sent to this number from our WhatsApp bot."
          />
        </div>

        <div className="mt-4 flex flex-col items-center justify-between gap-4 sm:flex-row">
          <div>
            <p className="text-sm text-muted">
              {selected.length === 0
                ? "No seats selected"
                : `Seats: ${[...selected].sort().join(", ")}`}
            </p>
            <p className="font-display text-2xl text-amber">
              {formatMoney(total)}
            </p>
          </div>
          <button
            type="submit"
            disabled={!canBook}
            className="btn btn-primary min-w-[10rem]"
          >
            {pending ? "Sending OTP…" : "Book Ticket"}
          </button>
        </div>
      </form>
    </div>
  );
}
