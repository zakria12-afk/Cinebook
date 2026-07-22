import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { ensureAppUser, type AppUser } from "@/lib/users";

export async function getOptionalUser(): Promise<AppUser | null> {
  if (!hasSupabaseEnv()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    return await ensureAppUser(user);
  } catch (e) {
    if (e instanceof Error && e.message === "ACCOUNT_DISABLED") {
      try {
        const supabase = await createClient();
        await supabase.auth.signOut();
      } catch {
        // ignore
      }
      return null;
    }
    return null;
  }
}

export async function requireUser(): Promise<AppUser> {
  const user = await getOptionalUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<AppUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}
