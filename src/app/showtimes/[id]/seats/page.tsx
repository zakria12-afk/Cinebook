import Link from "next/link";
import { notFound } from "next/navigation";
import { SeatMap } from "@/components/SeatMap";
import { prisma } from "@/lib/db";
import { getOptionalUser } from "@/lib/session";
import { formatShowtime } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
};

export default async function SeatsPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { error } = await searchParams;
  const user = await getOptionalUser();

  // Free seats held by expired OTP sessions
  await prisma.pendingBooking.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });

  const showtime = await prisma.showtime.findUnique({
    where: { id },
    include: {
      movie: true,
      seats: {
        where: { booking: { status: "CONFIRMED" } },
        select: { seatLabel: true },
      },
      pendingSeats: { select: { seatLabel: true } },
    },
  });

  if (!showtime) notFound();

  const reservedSeats = showtime.seats.map((s) => s.seatLabel);
  const heldSeats = showtime.pendingSeats.map((s) => s.seatLabel);
  const takenSeats = [...new Set([...reservedSeats, ...heldSeats])];
  const reservedSet = new Set(reservedSeats);
  const defaultPhone =
    user &&
    (await prisma.user.findUnique({
      where: { id: user.id },
      select: { phone: true },
    }))?.phone;

  return (
    <div className="mx-auto w-full max-w-6xl px-5 py-28 md:px-8">
      <Link
        href={`/movies/${showtime.movieId}`}
        className="nav-link text-sm text-muted"
      >
        ← {showtime.movie.title}
      </Link>
      <div className="mt-5 mb-2 section-rule" />
      <h1 className="animate-fade-up font-display text-4xl tracking-wide md:text-6xl">
        Choose your seats
      </h1>
      <p className="animate-fade-up-delay mt-3 text-muted">
        {formatShowtime(showtime.startsAt)} · {showtime.hall}
      </p>

      <div className="mt-10">
        <SeatMap
          showtimeId={showtime.id}
          rows={showtime.rows}
          cols={showtime.cols}
          priceCents={showtime.priceCents}
          takenSeats={takenSeats}
          reservedSeats={[...reservedSet]}
          defaultPhone={defaultPhone || ""}
          error={error}
        />
      </div>
    </div>
  );
}
