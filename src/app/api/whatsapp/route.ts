import { NextResponse } from "next/server";
import { getOptionalUser } from "@/lib/session";
import {
  getPersonalWhatsAppStatus,
  startPersonalWhatsApp,
} from "@/lib/whatsapp-personal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Baileys needs a long-lived process + writable session disk — not Vercel serverless. */
function vercelWhatsAppBlock() {
  if (!process.env.VERCEL) return null;
  return NextResponse.json(
    {
      state: "disconnected",
      qrDataUrl: null,
      botNumber: null,
      lastError:
        "WhatsApp bot cannot run on Vercel. Run `npm run dev` on your PC and open http://localhost:3000/admin/whatsapp to scan the QR, or host the bot on Railway/Render/a VPS.",
      vercelUnsupported: true,
    },
    { status: 501 },
  );
}

async function requireAdmin() {
  const user = await getOptionalUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  const blocked = vercelWhatsAppBlock();
  if (blocked) return blocked;

  try {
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
      },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;

  const blocked = vercelWhatsAppBlock();
  if (blocked) return blocked;

  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string };

    if (body.action === "logout") {
      const { logoutPersonalWhatsApp } = await import("@/lib/whatsapp-personal");
      await logoutPersonalWhatsApp();
      return NextResponse.json(getPersonalWhatsAppStatus());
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
            : "Failed to start WhatsApp. Try again locally.",
      },
      { status: 500 },
    );
  }
}
