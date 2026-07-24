"use client";

import { useCallback, useEffect, useState } from "react";

type Status = {
  state: "disconnected" | "qr" | "connecting" | "ready";
  qrDataUrl?: string | null;
  botNumber?: string | null;
  lastError?: string | null;
  vercelUnsupported?: boolean;
  error?: string;
};

async function readStatus(res: Response): Promise<Status> {
  const text = await res.text();
  if (!text.trim()) {
    throw new Error(
      "Empty response from server. WhatsApp bot does not work on Vercel — use localhost or a always-on host.",
    );
  }
  try {
    return JSON.parse(text) as Status;
  } catch {
    throw new Error(
      "Invalid response from server (not JSON). WhatsApp bot needs a long-running server, not Vercel serverless.",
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

  const onVercel = Boolean(status?.vercelUnsupported);

  return (
    <div className="mt-8 border border-line p-6">
      <h2 className="font-display text-2xl tracking-wide">Link personal WhatsApp</h2>
      <p className="mt-2 text-sm text-muted">
        No Meta Business registration. Scan once with phone{" "}
        <strong className="text-fg">03113771195</strong> (
        <span className="text-fg">+923113771195</span>). That phone becomes the
        bot and can message any customer.
      </p>

      {onVercel && (
        <div className="mt-4 rounded border border-amber/40 bg-amber/10 px-3 py-3 text-sm text-fg">
          <p className="font-medium text-amber">Vercel cannot host this bot</p>
          <p className="mt-2 text-muted">
            WhatsApp needs a PC or always-on server (Railway / Render / VPS). On
            your computer:
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
            <li>
              Open the project folder and run <code className="text-amber">npm run dev</code>
            </li>
            <li>
              Open{" "}
              <code className="text-amber">http://localhost:3000/admin/whatsapp</code>
            </li>
            <li>Click Show / refresh QR and scan with the bot phone</li>
          </ol>
          <p className="mt-2 text-muted">
            Keep that local server running while you need OTP / ticket messages.
            The public site on Vercel can still handle bookings; only WhatsApp
            sending must run on the always-on machine.
          </p>
        </div>
      )}

      {error && !onVercel && (
        <p className="mt-4 rounded border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

      {!onVercel && (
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
              Bot is online. OTPs and booking confirmations will be sent from this
              WhatsApp automatically.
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
