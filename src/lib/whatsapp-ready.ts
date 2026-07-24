import { isPersonalWhatsAppReady } from "@/lib/whatsapp-personal";
import {
  getRemoteWhatsAppBot,
  remoteWhatsAppIsReady,
} from "@/lib/whatsapp-remote";

/** True when personal WhatsApp bot (QR-linked) is connected. */
export async function canSendWhatsApp() {
  if (getRemoteWhatsAppBot()) {
    const ready = await remoteWhatsAppIsReady();
    if (ready) return { ready: true as const, via: "personal" as const };
    return { ready: false as const, via: null };
  }
  if (isPersonalWhatsAppReady()) {
    return { ready: true as const, via: "personal" as const };
  }
  return { ready: false as const, via: null };
}
