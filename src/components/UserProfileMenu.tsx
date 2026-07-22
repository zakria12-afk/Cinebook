import Link from "next/link";
import { logoutAction } from "@/app/actions";

type Props = {
  name: string;
  email?: string | null;
  role: string;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("");
}

export function UserProfileMenu({ name, email, role }: Props) {
  return (
    <div className="flex items-center gap-2 rounded border border-crimson/40 bg-bg-elevated/85 px-2 py-1.5 shadow-[0_0_24px_-12px_rgba(161,29,50,0.5)] backdrop-blur-md md:gap-3 md:px-3">
      <div
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber to-amber-deep font-display text-sm text-[#1a1008]"
        aria-hidden
      >
        {initials(name) || "U"}
      </div>
      <div className="min-w-0 leading-tight">
        <p className="truncate text-sm font-semibold text-fg">{name}</p>
        <p className="truncate text-[11px] text-muted">
          {email || role}
        </p>
      </div>
      <Link
        href="/account/profile"
        className="hidden text-xs font-semibold text-amber hover:underline sm:inline"
      >
        Profile
      </Link>
      <form action={logoutAction}>
        <button
          type="submit"
          className="btn btn-primary !px-3 !py-1.5 text-xs md:text-sm"
        >
          Log out
        </button>
      </form>
    </div>
  );
}
