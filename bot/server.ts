import express from "express";
import {
  getPersonalWhatsAppStatus,
  logoutPersonalWhatsApp,
  sendPersonalWhatsAppText,
  startPersonalWhatsApp,
} from "./whatsapp-personal.js";

const PORT = Number(process.env.PORT || 8080);
const SECRET = process.env.WHATSAPP_BOT_SECRET?.trim();

if (!SECRET) {
  console.warn(
    "[bot] WHATSAPP_BOT_SECRET is not set — all /status /start /send routes will return 401",
  );
}

const app = express();
app.use(express.json({ limit: "1mb" }));

function requireSecret(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
) {
  if (!SECRET) {
    return res.status(500).json({
      state: "disconnected",
      lastError: "Server missing WHATSAPP_BOT_SECRET",
    });
  }
  const header = req.header("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (token !== SECRET) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  return next();
}

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "cinebook-whatsapp-bot" });
});

app.get("/status", requireSecret, (_req, res) => {
  const status = getPersonalWhatsAppStatus();
  if (status.state === "disconnected") {
    void startPersonalWhatsApp();
  }
  res.json(getPersonalWhatsAppStatus());
});

app.post("/start", requireSecret, async (_req, res) => {
  try {
    const status = await startPersonalWhatsApp();
    res.json(status);
  } catch (err) {
    console.error("[bot] start failed", err);
    res.status(500).json({
      state: "disconnected",
      qrDataUrl: null,
      botNumber: null,
      lastError: err instanceof Error ? err.message : "Start failed",
    });
  }
});

app.post("/logout", requireSecret, async (_req, res) => {
  try {
    await logoutPersonalWhatsApp();
    res.json(getPersonalWhatsAppStatus());
  } catch (err) {
    console.error("[bot] logout failed", err);
    res.status(500).json({
      state: "disconnected",
      lastError: err instanceof Error ? err.message : "Logout failed",
    });
  }
});

app.post("/send", requireSecret, async (req, res) => {
  const to = typeof req.body?.to === "string" ? req.body.to : "";
  const body = typeof req.body?.body === "string" ? req.body.body : "";
  if (!to.trim() || !body.trim()) {
    return res.status(400).json({ ok: false, error: "to and body are required" });
  }
  const result = await sendPersonalWhatsAppText({ to, body });
  if (!result.ok) {
    return res.status(503).json(result);
  }
  return res.json(result);
});

app.listen(PORT, () => {
  console.log(`[bot] CineBook WhatsApp bot listening on :${PORT}`);
  console.log(`[bot] Session dir: ${process.env.WHATSAPP_SESSION_DIR || "./whatsapp-session"}`);
  // Restore session on boot if files exist
  void startPersonalWhatsApp().catch((err) =>
    console.error("[bot] boot connect failed", err),
  );
});
