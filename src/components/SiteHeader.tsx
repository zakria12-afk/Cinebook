import Link from "next/link";
import { getOptionalUser } from "@/lib/session";
import { HeaderScrollEffect } from "@/components/HeaderScrollEffect";
import { UserProfileMenu } from "@/components/UserProfileMenu";

export async function SiteHeader() {
  const user = await getOptionalUser();

  return (
    <header id="site-header" className="site-header fixed inset-x-0 top-0 z-40">
      <HeaderScrollEffect />
      <div className="marquee-bar" aria-hidden />
      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3 md:px-8 md:py-4">
        <nav className="flex items-center gap-3 md:gap-5">
          <Link href="/#now-showing" className="nav-link text-muted">
            Films
          </Link>
          {user && (
            <Link href="/bookings" className="nav-link hidden text-muted sm:inline">
              Tickets
            </Link>
          )}
        </nav>

        <Link
          href="/"
          className="brand-mark font-display text-2xl tracking-[0.18em] text-fg md:text-4xl"
        >
          CINEBOOK
        </Link>

        <nav className="flex flex-wrap items-center justify-end gap-2 md:gap-4">
          {user ? (
            <>
              {user.role === "ADMIN" && (
                <Link href="/admin" className="nav-link text-muted">
                  Admin
                </Link>
              )}
              <UserProfileMenu
                name={user.name || "User"}
                email={user.email}
                role={user.role}
              />
            </>
          ) : (
            <>
              <Link href="/login" className="nav-link text-muted">
                Log in
              </Link>
              <Link
                href="/signup"
                className="btn btn-primary !px-3 !py-1.5 text-[0.7rem] md:!px-4"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
