import { isPersonalWhatsAppReady } from "@/lib/whatsapp-personal";

/** True when personal WhatsApp bot (QR-linked) is connected. */
export function canSendWhatsApp() {
  if (isPersonalWhatsAppReady()) {
    return { ready: true as const, via: "personal" as const };
  }
  return { ready: false as const, via: null };
}
