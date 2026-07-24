# CineBook WhatsApp bot (Railway)

Always-on Baileys bot. The Vercel site calls this service to show QR and send OTP/ticket messages.

## 1. Deploy on Railway

1. Go to [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**
2. Select repo **zakria12-afk/Cinebook**
3. Open the service → **Settings**:
   - **Root Directory** = `bot`
4. **Variables** (add):
   - `WHATSAPP_BOT_SECRET` = a long random string (same value you will put on Vercel)
   - `WHATSAPP_SESSION_DIR` = `/data/whatsapp-session`
   - `WHATSAPP_BOT_DISPLAY` = `+923113771195`
5. **Volumes** → add volume:
   - Mount path = `/data`
6. **Settings → Networking → Generate Domain**  
   Copy the URL, e.g. `https://cinebook-whatsapp-xxxx.up.railway.app` (no trailing slash)
7. Wait until deploy is **Online**. Test: open `https://YOUR-RAILWAY-URL/health` → `{"ok":true,...}`

## 2. Connect Vercel

In Vercel → **cinebook-b29n** → **Settings → Environment Variables** (Production + Preview):

| Key | Value |
|-----|--------|
| `WHATSAPP_BOT_URL` | `https://YOUR-RAILWAY-URL` (no trailing slash) |
| `WHATSAPP_BOT_SECRET` | same secret as Railway |
| `WHATSAPP_BOT_DISPLAY` | `+923113771195` |

**Redeploy** the Vercel project.

## 3. Link the phone

1. Open `https://cinebook-b29n.vercel.app/admin/whatsapp` (admin login)
2. Click **Show / refresh QR**
3. On phone **03113771195**: WhatsApp → Linked devices → Link a device → scan
4. Status should become **ready**

Keep the Railway service running. Do not sleep/stop it or OTP sending will stop.
