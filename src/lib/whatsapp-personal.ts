import makeWASocket, {
  DisconnectReason,
  fetchLatestBaileysVersion,
  useMultiFileAuthState,
  type WASocket,
} from "@whiskeysockets/baileys";
import QRCode from "qrcode";
import pino from "pino";
import path from "path";
import fs from "fs";

export type PersonalWaStatus = {
  state: "disconnected" | "qr" | "connecting" | "ready";
  qrDataUrl?: string | null;
  botNumber?: string | null;
  lastError?: string | null;
};

type Store = {
  sock: WASocket | null;
  status: PersonalWaStatus;
  starting: Promise<void> | null;
};

const globalForWa = globalThis as unknown as { __cinebookWa?: Store };

function store(): Store {
  if (!globalForWa.__cinebookWa) {
    globalForWa.__cinebookWa = {
      sock: null,
      status: { state: "disconnected", qrDataUrl: null, botNumber: null },
      starting: null,
    };
  }
  return globalForWa.__cinebookWa;
}

function authDir() {
  const dir =
    process.env.WHATSAPP_SESSION_DIR?.trim() ||
    path.join(process.cwd(), "whatsapp-session");
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function toJid(phone: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("03") && digits.length === 11) {
    digits = `92${digits.slice(1)}`;
  }
  if (digits.startsWith("00")) digits = digits.slice(2);
  return `${digits}@s.whatsapp.net`;
}

export function getPersonalWhatsAppStatus(): PersonalWaStatus {
  return { ...store().status };
}

export function isPersonalWhatsAppReady() {
  return store().status.state === "ready" && Boolean(store().sock);
}

export async function startPersonalWhatsApp(): Promise<PersonalWaStatus> {
  const s = store();
  if (s.status.state === "ready" && s.sock) return getPersonalWhatsAppStatus();
  if (s.starting) {
    await s.starting;
    return getPersonalWhatsAppStatus();
  }

  s.starting = (async () => {
    try {
      const { state, saveCreds } = await useMultiFileAuthState(authDir());
      const { version } = await fetchLatestBaileysVersion();

      const sock = makeWASocket({
        version,
        auth: state,
        logger: pino({ level: "silent" }),
        printQRInTerminal: false,
        syncFullHistory: false,
        markOnlineOnConnect: false,
      });

      s.sock = sock;
      s.status = {
        state: "connecting",
        qrDataUrl: null,
        botNumber: s.status.botNumber,
        lastError: null,
      };

      sock.ev.on("creds.update", saveCreds);

      sock.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
          const qrDataUrl = await QRCode.toDataURL(qr, {
            margin: 1,
            width: 320,
          });
          s.status = {
            state: "qr",
            qrDataUrl,
            botNumber: null,
            lastError: null,
          };
        }

        if (connection === "open") {
          const id = sock.user?.id?.split(":")[0] || null;
          s.status = {
            state: "ready",
            qrDataUrl: null,
            botNumber: id ? `+${id}` : process.env.WHATSAPP_BOT_DISPLAY || null,
            lastError: null,
          };
          console.log(
            `[WhatsApp personal] Connected as ${s.status.botNumber}`,
          );
        }

        if (connection === "close") {
          const err = lastDisconnect?.error as
            | { output?: { statusCode?: number } }
            | undefined;
          const code = err?.output?.statusCode;
          const loggedOut = code === DisconnectReason.loggedOut;
          s.sock = null;
          s.status = {
            state: "disconnected",
            qrDataUrl: null,
            botNumber: null,
            lastError: loggedOut
              ? "Logged out. Scan QR again."
              : `Disconnected (${code ?? "unknown"}). Reconnecting…`,
          };

          if (!loggedOut) {
            // Auto-reconnect unless deliberately logged out
            s.starting = null;
            void startPersonalWhatsApp();
          } else {
            // Clear session on logout
            try {
              fs.rmSync(authDir(), { recursive: true, force: true });
            } catch {
              /* ignore */
            }
          }
        }
      });
    } finally {
      // keep starting promise cleared after first settle so reconnects can run
      setTimeout(() => {
        s.starting = null;
      }, 500);
    }
  })();

  await s.starting;
  return getPersonalWhatsAppStatus();
}

export async function logoutPersonalWhatsApp() {
  const s = store();
  try {
    await s.sock?.logout();
  } catch {
    /* ignore */
  }
  s.sock = null;
  s.status = { state: "disconnected", qrDataUrl: null, botNumber: null };
  try {
    fs.rmSync(authDir(), { recursive: true, force: true });
  } catch {
    /* ignore */
  }
}

export async function sendPersonalWhatsAppText(options: {
  to: string;
  body: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const s = store();
  if (!s.sock || s.status.state !== "ready") {
    // Try restore session if auth files exist
    const hasSession = fs.existsSync(path.join(authDir(), "creds.json"));
    if (hasSession) {
      await startPersonalWhatsApp();
    }
  }

  if (!s.sock || store().status.state !== "ready") {
    return {
      ok: false,
      error: "Personal WhatsApp bot is not linked. Admin must scan the QR code.",
    };
  }

  try {
    await s.sock.sendMessage(toJid(options.to), { text: options.body });
    console.log(
      `[WhatsApp personal] Sent from ${store().status.botNumber} → ${options.to}`,
    );
    return { ok: true };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[WhatsApp personal] Send failed:", msg);
    return { ok: false, error: msg };
  }
}
