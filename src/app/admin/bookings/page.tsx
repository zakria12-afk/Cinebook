import { cancelBookingAction } from "@/app/actions";
import { AdminNav } from "@/components/AdminNav";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatMoney, formatShowtime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  await requireAdmin();
  const bookings = await prisma.booking.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: true,
      seats: true,
      showtime: { include: { movie: true } },
    },
  });

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-28 md:px-8">
      <AdminNav current="Bookings" />
      <h1 className="mt-6 font-display text-4xl tracking-wide">Bookings</h1>

      <div className="mt-10 flex flex-col gap-4">
        {bookings.map((b) => (
          <div
            key={b.id}
            className="flex flex-wrap items-start justify-between gap-4 border-b border-line py-4"
          >
            <div>
              <p className="font-medium">{b.showtime.movie.title}</p>
              <p className="text-sm text-muted">
                {b.user.name} · {b.user.email} · {formatShowtime(b.showtime.startsAt)}
              </p>
              <p className="mt-1 text-sm">
                Seats: {b.seats.map((s) => s.seatLabel).sort().join(", ") || "—"} ·{" "}
                {formatMoney(b.totalCents)} ·{" "}
                <span
                  className={
                    b.status === "CONFIRMED" ? "text-success" : "text-danger"
                  }
                >
                  {b.status}
                </span>
              </p>
            </div>
            {b.status === "CONFIRMED" && (
              <form action={cancelBookingAction}>
                <input type="hidden" name="id" value={b.id} />
                <button type="submit" className="btn btn-ghost !py-1.5 text-sm text-danger">
                  Cancel & free seats
                </button>
              </form>
            )}
          </div>
        ))}
        {bookings.length === 0 && (
          <p className="text-muted">No bookings yet.</p>
        )}
      </div>
    </div>
  );
}
