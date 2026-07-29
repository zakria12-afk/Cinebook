import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import {
  formatMoney,
  formatShowDate,
  formatShowTime,
} from "@/lib/utils";
import { whatsappShareUrl } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ wa?: string; via?: string }>;
};

export default async function BookingConfirmationPage({
  params,
  searchParams,
}: Props) {
  const user = await requireUser();
  const { id } = await params;
  const { wa, via } = await searchParams;

  const booking = await prisma.booking.findUnique({
    where: { id },
    include: {
      seats: true,
      showtime: { include: { movie: true } },
      user: true,
    },
  });

  if (!booking) notFound();
  if (booking.userId !== user.id && user.role !== "ADMIN") notFound();

  const seats = booking.seats.map((s) => s.seatLabel).sort();
  const phone = booking.phone || booking.user.phone;
  const shareUrl = whatsappShareUrl({
    to: phone,
    movieTitle: booking.showtime.movie.title,
    showtime: formatShowDate(booking.showtime.startsAt),
    seats,
    bookingId: booking.id,
    totalCents: booking.totalCents,
    totalPkr: booking.totalPkr || undefined,
    transactionId: booking.transactionId || undefined,
    userName: booking.user.name,
    theatreName: booking.showtime.hall,
  });

  const sent = wa === "sent";

  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-5 py-28">
      <p className="animate-fade-up text-sm uppercase tracking-[0.3em] text-success">
        Confirmed
      </p>
      <h1 className="animate-fade-up font-display mt-2 text-5xl tracking-wide text-amber">
        You&apos;re booked
      </h1>

      {sent ? (
        <p className="animate-fade-up-delay mt-3 text-muted">
          A WhatsApp confirmation was sent to{" "}
          <span className="text-fg">{phone}</span>
          {via ? ` (${via})` : ""}.
        </p>
      ) : (
        <div className="animate-fade-up-delay mt-3 space-y-3">
          <p className="text-muted">
            Booking is confirmed. WhatsApp delivery may be pending until the
            admin links WhatsApp.
          </p>
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            Open WhatsApp confirmation
          </a>
        </div>
      )}

      <div className="animate-fade-up-delay mt-8 space-y-3 border-y border-line py-6">
        <Row label="Booking Confirmation" value="Yes" />
        <Row label="Customer Name" value={booking.user.name} />
        <Row label="Movie Name" value={booking.showtime.movie.title} />
        <Row label="Theatre Name" value={booking.showtime.hall} />
        <Row label="Date" value={formatShowDate(booking.showtime.startsAt)} />
        <Row label="Time" value={formatShowTime(booking.showtime.startsAt)} />
        <Row label="Seat Number(s)" value={seats.join(", ")} />
        <Row label="Booking ID" value={booking.id} />
        <Row label="Total Amount" value={formatMoney(booking.totalCents)} />
        {booking.transactionId && (
          <>
            <Row label="Payment" value="Easypaisa — Paid" />
            <Row label="Easypaisa account" value={booking.paymentAccount} />
            <Row label="Transaction ID" value={booking.transactionId} />
          </>
        )}
        <Row
          label="Booking Status"
          value={booking.status === "CONFIRMED" ? "Confirmed" : booking.status}
        />
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/bookings" className="btn btn-primary">
          View history
        </Link>
        <Link href="/" className="btn btn-ghost">
          Browse more
        </Link>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium">{value}</span>
    </div>
  );
}
