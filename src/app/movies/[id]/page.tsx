import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatMoney, formatShowtime } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function MoviePage({ params }: Props) {
  const { id } = await params;
  const movie = await prisma.movie.findUnique({
    where: { id },
    include: {
      showtimes: {
        where: { startsAt: { gte: new Date() } },
        orderBy: { startsAt: "asc" },
      },
    },
  });

  if (!movie || !movie.isActive) notFound();

  return (
    <div className="pt-20">
      <div className="relative min-h-[55vh] overflow-hidden">
        <Image
          src={movie.posterUrl}
          alt=""
          fill
          className="hero-kenburns object-cover opacity-35"
          sizes="100vw"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/85 to-bg/40" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[260px_1fr] md:px-8 lg:grid-cols-[300px_1fr]">
          <div className="poster-card relative mx-auto aspect-[2/3] w-52 overflow-hidden rounded-sm shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] ring-1 ring-crimson/30 md:mx-0 md:w-full">
            <Image
              src={movie.posterUrl}
              alt={movie.title}
              fill
              className="object-cover"
              sizes="300px"
            />
          </div>
          <div className="animate-fade-up flex flex-col justify-end pb-2">
            <p className="text-xs uppercase tracking-[0.3em] text-crimson">
              {movie.genre} · {movie.rating}
            </p>
            <h1 className="mt-3 font-display text-5xl tracking-wide text-amber md:text-7xl">
              {movie.title}
            </h1>
            <p className="mt-2 text-muted">{movie.durationMins} minutes</p>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-fg/90 md:text-lg">
              {movie.description}
            </p>
          </div>
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-5 py-14 md:px-8">
        <div className="lobby-board rounded-sm px-6 py-8 md:px-10">
          <div className="section-rule mb-3" />
          <p className="text-xs uppercase tracking-[0.35em] text-crimson">
            Schedule
          </p>
          <h2 className="mt-2 font-display text-3xl tracking-wide text-amber md:text-4xl">
            Showtimes
          </h2>
          <p className="mt-2 text-muted">Select a time to choose your seats.</p>

          <div className="mt-8 flex flex-col">
            {movie.showtimes.map((st, i) => (
              <Link
                key={st.id}
                href={`/showtimes/${st.id}/seats`}
                className="showtime-row stagger-item flex flex-wrap items-center justify-between gap-3 border-b border-line py-5"
                style={{ animationDelay: `${i * 0.05}s` }}
              >
                <div>
                  <p className="text-lg font-medium">
                    {formatShowtime(st.startsAt)}
                  </p>
                  <p className="text-sm text-muted">{st.hall}</p>
                </div>
                <span className="font-display text-xl tracking-wide text-amber">
                  {formatMoney(st.priceCents)}
                  <span className="ml-3 text-sm font-sans tracking-normal text-muted">
                    Book →
                  </span>
                </span>
              </Link>
            ))}
            {movie.showtimes.length === 0 && (
              <p className="text-muted">No upcoming showtimes for this film.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
