import { cancelBookingAction } from "@/app/actions";
import { AdminNav } from "@/components/AdminNav";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatMoney, formatPkr, formatShowtime } from "@/lib/utils";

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

  const recentPaid = bookings
    .filter((b) => b.transactionId && b.status === "CONFIRMED")
    .slice(0, 10);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-28 md:px-8">
      <AdminNav current="Bookings" />
      <h1 className="mt-6 font-display text-4xl tracking-wide">Bookings</h1>

      {recentPaid.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-2xl tracking-wide text-amber">
            Recent Easypaisa payments
          </h2>
          <p className="mt-1 text-sm text-muted">
            Users who submitted a Transaction ID — tickets auto-confirmed.
          </p>
          <div className="mt-4 flex flex-col gap-3">
            {recentPaid.map((b) => (
              <div
                key={`paid-${b.id}`}
                className="rounded border border-success/40 bg-success/10 px-4 py-3 text-sm"
              >
                <p className="font-medium text-success">
                  PAID via Easypaisa · {formatPkr(b.totalPkr || b.totalCents / 100)}
                </p>
                <p className="mt-1 text-fg">
                  {b.user.name} · {b.showtime.movie.title}
                </p>
                <p className="mt-1 text-muted">
                  TID:{" "}
                  <span className="font-mono text-fg">{b.transactionId}</span>
                  {" · "}
                  Account {b.paymentAccount}
                  {b.paidAt
                    ? ` · ${new Date(b.paidAt).toLocaleString("en-PK")}`
                    : ""}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="mt-10 flex flex-col gap-4">
        <h2 className="font-display text-2xl tracking-wide">All bookings</h2>
        {bookings.map((b) => (
          <div
            key={b.id}
            className="flex flex-wrap items-start justify-between gap-4 border-b border-line py-4"
          >
            <div>
              <p className="font-medium">{b.showtime.movie.title}</p>
              <p className="text-sm text-muted">
                {b.user.name} · {b.user.email} ·{" "}
                {formatShowtime(b.showtime.startsAt)}
              </p>
              <p className="mt-1 text-sm">
                Seats:{" "}
                {b.seats
                  .map((s) => s.seatLabel)
                  .sort()
                  .join(", ") || "—"}{" "}
                · {formatMoney(b.totalCents)} ·{" "}
                <span
                  className={
                    b.status === "CONFIRMED" ? "text-success" : "text-danger"
                  }
                >
                  {b.status}
                </span>
              </p>
              {b.transactionId ? (
                <p className="mt-2 text-sm text-success">
                  PAID via Easypaisa ({b.paymentAccount}) · TID{" "}
                  <span className="font-mono text-fg">{b.transactionId}</span>
                  {b.paidAt
                    ? ` · ${new Date(b.paidAt).toLocaleString("en-PK")}`
                    : ""}
                </p>
              ) : (
                <p className="mt-2 text-sm text-muted">No Easypaisa TID on file</p>
              )}
            </div>
            {b.status === "CONFIRMED" && (
              <form action={cancelBookingAction}>
                <input type="hidden" name="id" value={b.id} />
                <button
                  type="submit"
                  className="btn btn-ghost !py-1.5 text-sm text-danger"
                >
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
