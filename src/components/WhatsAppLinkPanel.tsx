"use client";

import { useCallback, useEffect, useState } from "react";

type Status = {
  state: "disconnected" | "qr" | "connecting" | "ready";
  qrDataUrl?: string | null;
  botNumber?: string | null;
  lastError?: string | null;
};

export function WhatsAppLinkPanel() {
  const [status, setStatus] = useState<Status | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/whatsapp", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load WhatsApp status");
      const data = (await res.json()) as Status;
      setStatus(data);
      setError(null);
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
      const data = (await res.json()) as Status;
      setStatus(data);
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
      const data = (await res.json()) as Status;
      setStatus(data);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8 border border-line p-6">
      <h2 className="font-display text-2xl tracking-wide">Link personal WhatsApp</h2>
      <p className="mt-2 text-sm text-muted">
        No Meta Business registration. Scan once with phone{" "}
        <strong className="text-fg">03113771195</strong> (
        <span className="text-fg">+923113771195</span>). That phone becomes the
        bot and can message any customer.
      </p>

      {error && (
        <p className="mt-4 rounded border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}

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
    </div>
  );
}
