import {
  createShowtimeAction,
  deleteShowtimeAction,
} from "@/app/actions";
import { FormWithState } from "@/components/FormWithState";
import { AdminNav } from "@/components/AdminNav";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatMoney, formatShowtime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminShowtimesPage() {
  await requireAdmin();
  const [movies, showtimes] = await Promise.all([
    prisma.movie.findMany({ orderBy: { title: "asc" } }),
    prisma.showtime.findMany({
      orderBy: { startsAt: "asc" },
      include: { movie: true },
    }),
  ]);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-28 md:px-8">
      <AdminNav current="Showtimes" />
      <h1 className="mt-6 font-display text-4xl tracking-wide">Showtimes</h1>

      <FormWithState
        action={createShowtimeAction}
        className="mt-8 max-w-xl border border-line p-6"
      >
        <h2 className="mb-4 font-medium">Add showtime</h2>
        <div className="field">
          <label className="label" htmlFor="movieId">
            Movie
          </label>
          <select id="movieId" name="movieId" required className="input">
            <option value="">Select…</option>
            {movies.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label className="label" htmlFor="startsAt">
            Starts at
          </label>
          <input
            id="startsAt"
            name="startsAt"
            type="datetime-local"
            required
            className="input"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="field">
            <label className="label" htmlFor="hall">
              Hall
            </label>
            <input id="hall" name="hall" defaultValue="Hall A" className="input" />
          </div>
          <div className="field">
            <label className="label" htmlFor="price">
              Price (USD)
            </label>
            <input
              id="price"
              name="price"
              type="number"
              step="0.01"
              defaultValue="12"
              required
              className="input"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="field">
            <label className="label" htmlFor="rows">
              Rows
            </label>
            <input id="rows" name="rows" type="number" defaultValue={8} className="input" />
          </div>
          <div className="field">
            <label className="label" htmlFor="cols">
              Columns
            </label>
            <input id="cols" name="cols" type="number" defaultValue={10} className="input" />
          </div>
        </div>
        <button type="submit" className="btn btn-primary">
          Add showtime
        </button>
      </FormWithState>

      <div className="mt-12 flex flex-col gap-3">
        {showtimes.map((st) => (
          <div
            key={st.id}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-3"
          >
            <div>
              <p className="font-medium">{st.movie.title}</p>
              <p className="text-sm text-muted">
                {formatShowtime(st.startsAt)} · {st.hall} ·{" "}
                {formatMoney(st.priceCents)} · {st.rows}×{st.cols}
              </p>
            </div>
            <form action={deleteShowtimeAction}>
              <input type="hidden" name="id" value={st.id} />
              <button type="submit" className="btn btn-ghost !py-1.5 text-sm text-danger">
                Delete
              </button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
