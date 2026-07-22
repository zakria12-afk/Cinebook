import type { Metadata } from "next";
import { Bebas_Neue, DM_Sans } from "next/font/google";
import { Suspense } from "react";
import { AuthSuccessToast } from "@/components/AuthSuccessToast";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

const display = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
});

const body = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
});

export const metadata: Metadata = {
  title: "CineBook — Movie Tickets",
  description: "Book cinema tickets in minutes with CineBook.",
};

export const dynamic = "force-dynamic";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} h-full`}>
      <body className="cinema-grain flex min-h-full flex-col antialiased">
        <SiteHeader />
        <Suspense fallback={null}>
          <AuthSuccessToast />
        </Suspense>
        <main className="flex flex-1 flex-col">{children}</main>
        <footer className="site-footer mt-auto px-5 py-12 text-center md:py-14">
          <div className="marquee-lights mb-4 justify-center" aria-hidden>
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
          <p className="font-display text-2xl tracking-[0.28em] text-amber">
            CINEBOOK
          </p>
          <p className="mt-2 text-xs uppercase tracking-[0.28em] text-muted">
            House lights · Open seats · WhatsApp tickets
          </p>
        </footer>
      </body>
    </html>
  );
}
