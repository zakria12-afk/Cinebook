"use client";

import { useCallback, useEffect, useState } from "react";

type Status = {
  state: "disconnected" | "qr" | "connecting" | "ready";
  qrDataUrl?: string | null;
  botNumber?: string | null;
  lastError?: string | null;
  needsRemoteBot?: boolean;
  error?: string;
};

async function readStatus(res: Response): Promise<Status> {
  const text = await res.text();
  if (!text.trim()) {
    throw new Error(
      "Empty response from server. Set WHATSAPP_BOT_URL to your Railway bot (see bot/README.md).",
    );
  }
  try {
    return JSON.parse(text) as Status;
  } catch {
    throw new Error(
      "Invalid response from server. Check WHATSAPP_BOT_URL on Vercel.",
    );
  }
}

export function WhatsAppLinkPanel() {
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/whatsapp", { cache: "no-store" });
      const data = await readStatus(res);
      if (data.error === "Unauthorized") {
        setError("Admin login required.");
        return;
      }
      setStatus(data);
      setError(data.lastError || null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Status error");
    }
  }, []);

  useEffect(() => {
    void refresh();
    const id = setInterval(() => void refresh(), 2500);
    return () => clearInterval(id);
  }, [refresh]);

  async function start() {
    setBusy(true);
    try {
      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "start" }),
      });
      const data = await readStatus(res);
      setStatus(data);
      setError(data.lastError || null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Start failed");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    try {
      const res = await fetch("/api/whatsapp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
      const data = await readStatus(res);
      setStatus(data);
      setError(data.lastError || null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Logout failed");
    } finally {
      setBusy(false);
    }
  }

  const needsSetup = Boolean(status?.needsRemoteBot);

  return (
    <div className="mt-8 border border-line p-6">
      <h2 className="font-display text-2xl tracking-wide">Link personal WhatsApp</h2>
      <p className="mt-2 text-sm text-muted">
        No Meta Business registration. Scan once with phone{" "}
        <strong className="text-fg">03113771195</strong> (
        <span className="text-fg">+923113771195</span>). The bot runs on Railway;
        this page on Vercel shows the QR and sends OTP via that service.
      </p>

      {needsSetup && (
        <div className="mt-4 rounded border border-amber/40 bg-amber/10 px-3 py-3 text-sm text-fg">
          <p className="font-medium text-amber">Connect Railway bot</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
            <li>
              Deploy the <code className="text-amber">bot/</code> folder on Railway
              (see <code className="text-amber">bot/README.md</code>)
            </li>
            <li>
              Add <code className="text-amber">WHATSAPP_BOT_URL</code> and{" "}
              <code className="text-amber">WHATSAPP_BOT_SECRET</code> on Vercel
            </li>
            <li>Redeploy Vercel, then refresh this page</li>
          </ol>
        </div>
      )}

      {error && !needsSetup && (
        <p className="mt-4 rounded border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      {!needsSetup && (
        <>
          <div className="mt-4 text-sm">
            Status:{" "}
            <span className="text-amber font-medium">
              {status?.state || "loading…"}
            </span>
            {status?.botNumber && (
              <span className="text-muted"> · linked as {status.botNumber}</span>
            )}
          </div>

          {status?.state === "ready" ? (
            <p className="mt-4 rounded border border-success/40 bg-success/10 px-3 py-2 text-sm text-success">
              Bot is online on Railway. OTPs and booking confirmations will be
              sent from this WhatsApp automatically.
            </p>
          ) : null}

          {status?.qrDataUrl && (
            <div className="mt-6 flex flex-col items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={status.qrDataUrl}
                alt="WhatsApp QR code"
                className="rounded bg-white p-3"
                width={280}
                height={280}
              />
              <p className="text-center text-sm text-muted">
                WhatsApp → Linked devices → Link a device → scan this QR
              </p>
            </div>
          )}

          {status?.lastError && (
            <p className="mt-3 text-sm text-danger">{status.lastError}</p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy || status?.state === "ready"}
              onClick={() => void start()}
            >
              {busy ? "Working…" : "Show / refresh QR"}
            </button>
            {status?.state === "ready" && (
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => void logout()}
              >
                Unlink WhatsApp
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
