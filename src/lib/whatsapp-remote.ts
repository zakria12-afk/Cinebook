import type { PersonalWaStatus } from "@/lib/whatsapp-personal";

export type RemoteBotConfig = {
  url: string;
  secret: string;
};

export function getRemoteWhatsAppBot(): RemoteBotConfig | null {
  const url = process.env.WHATSAPP_BOT_URL?.trim().replace(/\/$/, "");
  const secret = process.env.WHATSAPP_BOT_SECRET?.trim();
  if (!url || !secret) return null;
  return { url, secret };
}

async function botFetch(
  config: RemoteBotConfig,
  path: string,
  init?: RequestInit,
) {
  const res = await fetch(`${config.url}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${config.secret}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  const text = await res.text();
  let data: unknown = null;
  if (text.trim()) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Bot returned non-JSON (${res.status})`);
    }
  }
  return { res, data };
}

export async function remoteWhatsAppStatus(): Promise<PersonalWaStatus> {
  const config = getRemoteWhatsAppBot();
  if (!config) {
    throw new Error("WHATSAPP_BOT_URL / WHATSAPP_BOT_SECRET not set");
  }
  const { res, data } = await botFetch(config, "/status");
  if (!res.ok) {
    const err = data as { lastError?: string; error?: string } | null;
    throw new Error(
      err?.lastError || err?.error || `Bot status failed (${res.status})`,
    );
  }
  return data as PersonalWaStatus;
}

export async function remoteWhatsAppStart(): Promise<PersonalWaStatus> {
  const config = getRemoteWhatsAppBot();
  if (!config) {
    throw new Error("WHATSAPP_BOT_URL / WHATSAPP_BOT_SECRET not set");
  }
  const { res, data } = await botFetch(config, "/start", { method: "POST" });
  if (!res.ok) {
    const err = data as { lastError?: string; error?: string } | null;
    throw new Error(
      err?.lastError || err?.error || `Bot start failed (${res.status})`,
    );
  }
  return data as PersonalWaStatus;
}

export async function remoteWhatsAppLogout(): Promise<PersonalWaStatus> {
  const config = getRemoteWhatsAppBot();
  if (!config) {
    throw new Error("WHATSAPP_BOT_URL / WHATSAPP_BOT_SECRET not set");
  }
  const { res, data } = await botFetch(config, "/logout", { method: "POST" });
  if (!res.ok) {
    const err = data as { lastError?: string; error?: string } | null;
    throw new Error(
      err?.lastError || err?.error || `Bot logout failed (${res.status})`,
    );
  }
  return data as PersonalWaStatus;
}

export async function remoteWhatsAppSend(options: {
  to: string;
  body: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const config = getRemoteWhatsAppBot();
  if (!config) {
    return { ok: false, error: "Remote WhatsApp bot URL not configured" };
  }
  try {
    const { res, data } = await botFetch(config, "/send", {
      method: "POST",
      body: JSON.stringify(options),
    });
    const payload = data as { ok?: boolean; error?: string } | null;
    if (!res.ok || !payload?.ok) {
      return {
        ok: false,
        error: payload?.error || `Bot send failed (${res.status})`,
      };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Bot send failed",
    };
  }
}

export async function remoteWhatsAppIsReady(): Promise<boolean> {
  try {
    const status = await remoteWhatsAppStatus();
    return status.state === "ready";
  } catch {
    return false;
  }
}
