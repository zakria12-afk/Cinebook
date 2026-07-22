import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const links = [
  { href: "/admin/movies", label: "Movies", desc: "Add, edit, and deactivate films" },
  { href: "/admin/showtimes", label: "Showtimes", desc: "Schedule halls and pricing" },
  { href: "/admin/bookings", label: "Bookings", desc: "View and cancel reservations" },
  { href: "/admin/users", label: "Users", desc: "Manage customer accounts" },
  { href: "/admin/whatsapp", label: "WhatsApp", desc: "Link personal WhatsApp bot (QR)" },
];

export default async function AdminHomePage() {
  await requireAdmin();

  const [movies, showtimes, bookings, users] = await Promise.all([
    prisma.movie.count(),
    prisma.showtime.count(),
    prisma.booking.count({ where: { status: "CONFIRMED" } }),
    prisma.user.count(),
  ]);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-28 md:px-8">
      <h1 className="font-display text-5xl tracking-wide text-amber">Admin</h1>
      <p className="mt-2 text-muted">Manage the CineBook catalogue and bookings.</p>

      <div className="mt-8 flex flex-wrap gap-6 text-sm text-muted">
        <span>
          <strong className="text-fg">{movies}</strong> movies
        </span>
        <span>
          <strong className="text-fg">{showtimes}</strong> showtimes
        </span>
        <span>
          <strong className="text-fg">{bookings}</strong> confirmed bookings
        </span>
        <span>
          <strong className="text-fg">{users}</strong> users
        </span>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="border border-line p-6 transition hover:border-amber"
          >
            <p className="font-display text-2xl tracking-wide">{l.label}</p>
            <p className="mt-2 text-sm text-muted">{l.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
