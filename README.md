# CineBook

Movie ticket booking with WhatsApp OTP + booking confirmations from a **personal WhatsApp** bot. Auth, database, and poster storage run on **Supabase**.

## Quick start

1. Create a free project at [supabase.com](https://supabase.com)
2. In **Project Settings → API**, copy into `.env`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (secret — server only)
3. In **Project Settings → Database**, copy connection strings:
   - `DATABASE_URL` — Transaction pooler (port **6543**), add `?pgbouncer=true`
   - `DIRECT_URL` — Session / direct (port **5432**)
4. In **Authentication → Providers**, optionally enable **Google**. Then set `NEXT_PUBLIC_SUPABASE_GOOGLE_ENABLED=true` and add redirect URL:
   - `http://localhost:3000/auth/callback`
5. In **Authentication → URL configuration**, set Site URL to `http://localhost:3000` and add redirect URLs for `/auth/callback` and `/reset-password`.
6. For local login without email confirm, disable **Confirm email** under Authentication → Providers → Email (or leave on; seed users are pre-confirmed).

```bash
npm install
npm run db:setup
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`db:setup` pushes the Prisma schema, creates the public **`posters`** Storage bucket, and seeds demo Auth users + movies.

### Demo accounts

| Role  | Email                   | Password  |
|-------|-------------------------|-----------|
| Admin | admin@cinebook.local    | admin123  |
| User  | demo@cinebook.local     | user123   |

## Stack

| Layer | Service |
|-------|---------|
| Auth | Supabase Auth (email/password + optional Google) |
| Database | Supabase Postgres via Prisma |
| Storage | Supabase Storage bucket `posters` (admin movie uploads) |
| Booking OTP | Personal WhatsApp bot (Baileys) — unchanged |

## WhatsApp bot (personal number)

Bot phone: **03113771195** → **+923113771195**

1. Log in as admin
2. Open **Admin → WhatsApp** (`/admin/whatsapp`)
3. Click **Show / refresh QR**
4. On that phone: WhatsApp → **Linked devices** → **Link a device** → scan the QR
5. When status is **ready**, OTPs and booking confirmations are sent automatically

Until the bot is linked, OTPs are printed in the **server console** for local testing.

## Confirmation emails (SMTP)

Optional for login/signup success emails (password reset uses Supabase Auth email).

**Option A — Gmail**

1. Turn on [2-Step Verification](https://myaccount.google.com/signinoptions/two-step-verification)
2. Create an [App Password](https://myaccount.google.com/apppasswords)
3. Set `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` in `.env`

**Option B — Dev**  
Leave SMTP empty. Ethereal preview URLs print in the server console.

## Scripts

- `npm run db:setup` — push schema + ensure Storage bucket + seed
- `npm run db:seed` — re-seed data
- `npm run dev` — development server
