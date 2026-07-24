import { AdminNav } from "@/components/AdminNav";
import { WhatsAppLinkPanel } from "@/components/WhatsAppLinkPanel";
import { requireAdmin } from "@/lib/session";
import { WHATSAPP_BOT_NUMBER } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export default async function AdminWhatsAppPage() {
  await requireAdmin();

  return (
    <div className="mx-auto w-full max-w-5xl px-5 py-28 md:px-8">
      <AdminNav current="WhatsApp" />
      <h1 className="mt-6 font-display text-4xl tracking-wide">WhatsApp bot</h1>
      <p className="mt-2 max-w-2xl text-muted">
        Use your personal WhatsApp ({WHATSAPP_BOT_NUMBER}) as the CineBook bot —
        no Business API signup. The bot process runs on Railway; scan the QR here
        once, then OTPs and booking messages go to every customer.
      </p>
      <WhatsAppLinkPanel />
    </div>
  );
}
