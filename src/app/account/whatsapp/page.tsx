import Link from "next/link";
import { requireUser } from "@/lib/session";
import { canSendWhatsApp } from "@/lib/whatsapp-ready";
import { WHATSAPP_BOT_NUMBER } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function WhatsAppInfoPage() {
  const user = await requireUser();
  const bot = await canSendWhatsApp();

  return (
    <div className="mx-auto w-full max-w-lg px-5 py-28 md:px-8">
      <p className="text-sm uppercase tracking-[0.25em] text-amber">WhatsApp</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">Bot status</h1>
      <p className="mt-3 text-muted">
        Booking OTPs and confirmations are sent from personal WhatsApp bot{" "}
        <span className="text-fg">{WHATSAPP_BOT_NUMBER}</span> (no Meta Business
        account required).
      </p>

      {bot.ready ? (
        <p className="mt-6 rounded border border-success/40 bg-success/10 px-3 py-2 text-sm text-success">
          Bot is online. Messages will be delivered to customer WhatsApp numbers.
        </p>
      ) : (
        <div className="mt-6 rounded border border-amber/40 bg-amber/10 p-4 text-sm text-amber">
          <p className="font-medium">Bot not linked yet</p>
          <p className="mt-2 text-muted">
            An admin must scan the QR code once on the WhatsApp admin page.
          </p>
          {user.role === "ADMIN" && (
            <Link href="/admin/whatsapp" className="btn btn-primary mt-4 inline-flex">
              Link WhatsApp bot
            </Link>
          )}
        </div>
      )}

      <p className="mt-8 text-sm text-muted">
        <Link href="/" className="text-amber hover:underline">
          Back to movies
        </Link>
      </p>
    </div>
  );
}
