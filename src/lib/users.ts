import type { User as AuthUser } from "@supabase/supabase-js";
import type { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { createAdminClient } from "@/lib/supabase/admin";

export type AppUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  phone: string;
  image?: string | null;
};

function roleFromAuth(user: AuthUser): Role {
  const meta = user.app_metadata?.role;
  return meta === "ADMIN" ? "ADMIN" : "USER";
}

/** Ensure a Prisma profile exists for a Supabase Auth user. */
export async function ensureAppUser(authUser: AuthUser): Promise<AppUser> {
  const email = (authUser.email || "").toLowerCase();
  const meta = authUser.user_metadata || {};
  const name =
    (typeof meta.name === "string" && meta.name.trim()) ||
    (typeof meta.full_name === "string" && meta.full_name.trim()) ||
    email.split("@")[0] ||
    "User";
  const phone =
    (typeof meta.phone === "string" && meta.phone.trim()) || "";
  const image =
    (typeof meta.avatar_url === "string" && meta.avatar_url) ||
    (typeof meta.picture === "string" && meta.picture) ||
    null;
  const role = roleFromAuth(authUser);

  const existing = await prisma.user.findUnique({ where: { id: authUser.id } });
  if (existing) {
    if (!existing.isActive) {
      throw new Error("ACCOUNT_DISABLED");
    }
    const updated = await prisma.user.update({
      where: { id: authUser.id },
      data: {
        email: email || existing.email,
        name: existing.name || name,
        image: image ?? existing.image,
        ...(role === "ADMIN" && existing.role !== "ADMIN"
          ? { role: "ADMIN" }
          : {}),
      },
    });
    return {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      role: updated.role,
      phone: updated.phone,
      image: updated.image,
    };
  }

  // Email may already exist from a previous seed with a different id — replace carefully
  const byEmail = email
    ? await prisma.user.findUnique({ where: { email } })
    : null;
  if (byEmail) {
    await prisma.user.delete({ where: { id: byEmail.id } });
  }

  const created = await prisma.user.create({
    data: {
      id: authUser.id,
      name,
      email: email || `${authUser.id}@users.local`,
      phone,
      image,
      role,
    },
  });

  return {
    id: created.id,
    name: created.name,
    email: created.email,
    role: created.role,
    phone: created.phone,
    image: created.image,
  };
}

export async function setAuthRole(userId: string, role: Role) {
  const admin = createAdminClient();
  await admin.auth.admin.updateUserById(userId, {
    app_metadata: { role },
  });
}
