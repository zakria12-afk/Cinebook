import Link from "next/link";

export function AdminNav({ current }: { current: string }) {
  const items = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/movies", label: "Movies" },
    { href: "/admin/showtimes", label: "Showtimes" },
    { href: "/admin/bookings", label: "Bookings" },
    { href: "/admin/users", label: "Users" },
    { href: "/admin/whatsapp", label: "WhatsApp" },
  ];
  return (
    <nav className="flex flex-wrap gap-4 text-sm">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          className={
            i.label === current ? "text-amber" : "text-muted hover:text-amber"
          }
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}
