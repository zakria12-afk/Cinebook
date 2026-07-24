import { NextResponse } from "next/server";
import { getOptionalUser } from "@/lib/session";
import {
  getPersonalWhatsAppStatus,
  startPersonalWhatsApp,
} from "@/lib/whatsapp-personal";
import {
  getRemoteWhatsAppBot,
  remoteWhatsAppLogout,
  remoteWhatsAppStart,
  remoteWhatsAppStatus,
} from "@/lib/whatsapp-remote";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function requireAdmin() {
  const user = await getOptionalUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

/** Vercel has no always-on process — require Railway bot URL there. */
function missingRemoteOnVercel() {
  if (!process.env.VERCEL) return null;
  if (getRemoteWhatsAppBot()) return null;
  return NextResponse.json(
    {
      state: "disconnected",
      qrDataUrl: null,
      botNumber: null,
      lastError:
        "Set WHATSAPP_BOT_URL and WHATSAPP_BOT_SECRET on Vercel (pointing at your Railway bot). See bot/README.md.",
      needsRemoteBot: true,
    },
    { status: 501 },
  );
}

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const blocked = missingRemoteOnVercel();
  if (blocked) return blocked;

  try {
    if (getRemoteWhatsAppBot()) {
      const status = await remoteWhatsAppStatus();
      return NextResponse.json(status);
    }

    const status = getPersonalWhatsAppStatus();
    if (status.state === "disconnected") {
      void startPersonalWhatsApp();
    }
    return NextResponse.json(getPersonalWhatsAppStatus());
  } catch (err) {
    console.error("[api/whatsapp GET]", err);
    return NextResponse.json(
      {
        state: "disconnected",
        lastError:
          err instanceof Error ? err.message : "Failed to load WhatsApp status",
        needsRemoteBot: Boolean(process.env.VERCEL),
      },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const blocked = missingRemoteOnVercel();
  if (blocked) return blocked;

  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string };
    const remote = getRemoteWhatsAppBot();

    if (body.action === "logout") {
      if (remote) {
        return NextResponse.json(await remoteWhatsAppLogout());
      }
      const { logoutPersonalWhatsApp } = await import("@/lib/whatsapp-personal");
      await logoutPersonalWhatsApp();
      return NextResponse.json(getPersonalWhatsAppStatus());
    }

    if (remote) {
      return NextResponse.json(await remoteWhatsAppStart());
    }

    const status = await startPersonalWhatsApp();
    return NextResponse.json(status);
  } catch (err) {
    console.error("[api/whatsapp POST]", err);
    return NextResponse.json(
      {
        state: "disconnected",
        qrDataUrl: null,
        botNumber: null,
        lastError:
          err instanceof Error
            ? err.message
            : "Failed to start WhatsApp bot.",
        needsRemoteBot: Boolean(process.env.VERCEL),
      },
      { status: 500 },
    );
  }
}
