import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { formatMoney, formatShowtime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  const user = await requireUser();
  const bookings = await prisma.booking.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      seats: true,
      showtime: { include: { movie: true } },
    },
  });

  return (
    <div className="mx-auto w-full max-w-3xl px-5 py-28 md:px-8">
      <div className="mb-3 section-rule" />
      <h1 className="font-display text-5xl tracking-wide text-amber md:text-6xl">
        My bookings
      </h1>
      <p className="mt-3 text-muted">Your ticket history with CineBook.</p>

      <div className="mt-12 flex flex-col gap-2">
        {bookings.map((b, i) => (
          <Link
            key={b.id}
            href={`/bookings/${b.id}`}
            className="showtime-row stagger-item block border-b border-line py-6"
            style={{ animationDelay: `${i * 0.05}s` }}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-display text-2xl tracking-wide md:text-3xl">
                  {b.showtime.movie.title}
                </p>
                <p className="mt-1 text-sm text-muted">
                  {formatShowtime(b.showtime.startsAt)} · {b.showtime.hall}
                </p>
                <p className="mt-2 text-sm">
                  Seats:{" "}
                  {b.seats.map((s) => s.seatLabel).sort().join(", ") || "—"}
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-xl text-amber">
                  {formatMoney(b.totalCents)}
                </p>
                <p
                  className={`mt-1 text-xs uppercase tracking-wider ${
                    b.status === "CONFIRMED" ? "text-success" : "text-danger"
                  }`}
                >
                  {b.status}
                </p>
              </div>
            </div>
          </Link>
        ))}

        {bookings.length === 0 && (
          <p className="text-muted">
            No bookings yet.{" "}
            <Link href="/" className="text-amber hover:underline">
              Browse movies
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
