import {
  deleteMovieAction,
  upsertMovieAction,
} from "@/app/actions";
import { AdminNav } from "@/components/AdminNav";
import { FormWithState } from "@/components/FormWithState";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminMoviesPage() {
  await requireAdmin();
  const movies = await prisma.movie.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-28 md:px-8">
      <AdminNav current="Movies" />
      <h1 className="mt-6 font-display text-4xl tracking-wide">Movies</h1>

      <FormWithState
        action={upsertMovieAction}
        className="mt-8 max-w-xl border border-line p-6"
      >
        <h2 className="mb-4 font-medium">Add movie</h2>
        <Field name="title" label="Title" required />
        <div className="field">
          <label className="label" htmlFor="description">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            className="input"
            required
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="posterFile">
            Poster upload (Supabase Storage)
          </label>
          <input
            id="posterFile"
            name="posterFile"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="input"
          />
        </div>
        <Field
          name="posterUrl"
          label="Or poster URL"
          placeholder="https://… or leave blank if uploading"
        />
        <div className="grid grid-cols-2 gap-3">
          <Field
            name="durationMins"
            label="Duration (min)"
            type="number"
            required
          />
          <Field name="genre" label="Genre" required />
        </div>
        <Field name="rating" label="Rating" placeholder="PG-13" required />
        <label className="mb-4 flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" name="isActive" defaultChecked /> Active
        </label>
        <button type="submit" className="btn btn-primary">
          Save movie
        </button>
      </FormWithState>

      <div className="mt-12 flex flex-col gap-4">
        {movies.map((m) => (
          <div
            key={m.id}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4"
          >
            <div>
              <p className="font-medium">
                {m.title}{" "}
                {!m.isActive && (
                  <span className="text-xs text-danger">(inactive)</span>
                )}
              </p>
              <p className="text-sm text-muted">
                {m.genre} · {m.durationMins} min · {m.rating}
              </p>
            </div>
            <form action={deleteMovieAction}>
              <input type="hidden" name="id" value={m.id} />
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

function Field({
  name,
  label,
  type = "text",
  required,
  placeholder,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div className="field">
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        className="input"
      />
    </div>
  );
}
