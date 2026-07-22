import { NextResponse } from "next/server";
import { getOptionalUser } from "@/lib/session";
import {
  getPersonalWhatsAppStatus,
  startPersonalWhatsApp,
} from "@/lib/whatsapp-personal";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getOptionalUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const status = getPersonalWhatsAppStatus();
  if (status.state === "disconnected") {
    void startPersonalWhatsApp();
  }

  return NextResponse.json(getPersonalWhatsAppStatus());
}

export async function POST(req: Request) {
  const user = await getOptionalUser();
  if (!user || user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { action?: string };

  if (body.action === "logout") {
    const { logoutPersonalWhatsApp } = await import("@/lib/whatsapp-personal");
    await logoutPersonalWhatsApp();
    return NextResponse.json(getPersonalWhatsAppStatus());
  }

  const status = await startPersonalWhatsApp();
  return NextResponse.json(status);
}
