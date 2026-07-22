import { toggleUserActiveAction } from "@/app/actions";
import { AdminNav } from "@/components/AdminNav";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  await requireAdmin();
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { bookings: true } } },
  });

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-28 md:px-8">
      <AdminNav current="Users" />
      <h1 className="mt-6 font-display text-4xl tracking-wide">Users</h1>

      <div className="mt-10 flex flex-col gap-3">
        {users.map((u) => (
          <div
            key={u.id}
            className="flex flex-wrap items-center justify-between gap-3 border-b border-line py-4"
          >
            <div>
              <p className="font-medium">
                {u.name}{" "}
                <span className="text-xs uppercase tracking-wider text-amber">
                  {u.role}
                </span>
                {!u.isActive && (
                  <span className="ml-2 text-xs text-danger">disabled</span>
                )}
              </p>
              <p className="text-sm text-muted">
                {u.email} · {u.phone} · {u._count.bookings} bookings
              </p>
            </div>
            {u.role !== "ADMIN" && (
              <form action={toggleUserActiveAction}>
                <input type="hidden" name="id" value={u.id} />
                <button type="submit" className="btn btn-ghost !py-1.5 text-sm">
                  {u.isActive ? "Disable" : "Enable"}
                </button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
