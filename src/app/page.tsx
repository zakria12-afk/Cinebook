import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const movies = await prisma.movie.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    include: {
      showtimes: {
        where: { startsAt: { gte: new Date() } },
        orderBy: { startsAt: "asc" },
        take: 1,
      },
    },
  });

  const featured = movies[0];
  const lineup = movies.slice(0, 8);

  return (
    <div>
      {/* Full-bleed theater stage */}
      <section className="hero-stage relative min-h-[100svh] overflow-hidden">
        {featured ? (
          <>
            <div className="absolute inset-0 overflow-hidden">
              <Image
                src={featured.posterUrl}
                alt=""
                fill
                priority
                className="hero-kenburns object-cover"
                sizes="100vw"
              />
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/75 to-bg/20" />
            <div className="absolute inset-0 bg-gradient-to-r from-bg via-bg/50 to-bg/30" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-bg to-transparent" />
          </>
        ) : (
          <div className="absolute inset-0 bg-bg-elevated" />
        )}
        <div className="curtain-edge left" aria-hidden />
        <div className="curtain-edge right" aria-hidden />

        <div className="relative z-[3] mx-auto flex min-h-[100svh] max-w-5xl flex-col items-center justify-end px-5 pb-20 pt-28 text-center md:pb-28">
          <div className="marquee-lights" aria-hidden>
            {Array.from({ length: 11 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
          <p className="hero-title font-display text-6xl leading-none text-amber md:text-8xl lg:text-[7.25rem]">
            CINEBOOK
          </p>
          <p className="animate-fade-up-delay mt-3 text-xs uppercase tracking-[0.45em] text-crimson md:text-sm">
            Private screening · Open booking
          </p>
          <h1 className="animate-fade-up-delay mt-6 max-w-xl text-xl font-medium text-fg md:text-2xl">
            Your seat. Your show. Booked in minutes.
          </h1>
          <p className="animate-fade-up-delay-2 mt-3 max-w-md text-muted">
            Step into the lobby, pick tonight&apos;s film, and lock your seats
            before the house lights fade.
          </p>
          <div className="animate-fade-up-delay-2 mt-9 flex flex-wrap items-center justify-center gap-3">
            <a href="#now-showing" className="btn btn-primary">
              Enter lobby
            </a>
            {featured && (
              <Link href={`/movies/${featured.id}`} className="btn btn-ghost">
                Now playing · {featured.title}
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Lobby board — cinema schedule layout */}
      <section
        id="now-showing"
        className="relative mx-auto max-w-6xl px-4 py-16 md:px-8 md:py-24"
      >
        <div className="lobby-board film-perforations rounded-sm px-6 py-10 md:px-12 md:py-14">
          <div className="flex flex-col items-center text-center">
            <div className="section-rule mb-4" />
            <p className="text-xs uppercase tracking-[0.4em] text-crimson">
              Tonight&apos;s program
            </p>
            <h2 className="mt-2 font-display text-4xl tracking-[0.08em] text-amber md:text-6xl">
              Now showing
            </h2>
            <p className="mt-3 max-w-md text-sm text-muted md:text-base">
              Choose a title from the board, pick a showtime, and claim your
              seats.
            </p>
          </div>

          {lineup.length > 0 ? (
            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {lineup.map((movie, i) => (
                <Link
                  key={movie.id}
                  href={`/movies/${movie.id}`}
                  className="stagger-item group block"
                  style={{ animationDelay: `${0.04 + i * 0.06}s` }}
                >
                  <div className="poster-card relative aspect-[2/3] overflow-hidden rounded-sm bg-bg ring-1 ring-crimson/25">
                    <Image
                      src={movie.posterUrl}
                      alt={movie.title}
                      fill
                      className="object-cover transition duration-700 ease-out group-hover:scale-110"
                      sizes="(max-width: 640px) 100vw, 25vw"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent opacity-90" />
                    <div className="absolute inset-x-0 bottom-0 p-3 pt-16">
                      <p className="font-display text-xl tracking-wide text-fg transition group-hover:text-amber md:text-2xl">
                        {movie.title}
                      </p>
                      <p className="mt-1 text-[11px] uppercase tracking-[0.18em] text-muted">
                        {movie.genre} · {movie.rating}
                      </p>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-10 text-center text-muted">
              No films on the board yet. Check back soon.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
