import nodemailer, { type Transporter } from "nodemailer";

export type AuthEmailKind = "signup" | "login";

type MailTransport = {
  transporter: Transporter;
  from: string;
  mode: "smtp" | "ethereal";
};

const globalForMail = globalThis as unknown as {
  __cinebookMail?: MailTransport;
  __cinebookMailPromise?: Promise<MailTransport>;
};

function appName() {
  return process.env.APP_NAME?.trim() || "CineBook";
}

function hasSmtpEnv() {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim(),
  );
}

async function getMailTransport(): Promise<MailTransport> {
  if (globalForMail.__cinebookMail) return globalForMail.__cinebookMail;
  if (globalForMail.__cinebookMailPromise) {
    return globalForMail.__cinebookMailPromise;
  }

  globalForMail.__cinebookMailPromise = (async () => {
    if (hasSmtpEnv()) {
      const port = Number(process.env.SMTP_PORT || 587);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      try {
        await transporter.verify();
        console.log(
          `[Email] SMTP ready (${process.env.SMTP_HOST}:${port} as ${process.env.SMTP_USER})`,
        );
      } catch (error) {
        console.error("[Email] SMTP verify failed — check SMTP_* in .env", error);
        throw error;
      }

      const transport: MailTransport = {
        transporter,
        from:
          process.env.SMTP_FROM?.trim() ||
          `"${appName()}" <${process.env.SMTP_USER}>`,
        mode: "smtp",
      };
      globalForMail.__cinebookMail = transport;
      return transport;
    }

    // Dev fallback: Ethereal catch test inbox (no real Gmail needed)
    const testAccount = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false,
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });

    console.log("[Email] Using Ethereal test SMTP (dev)");
    console.log(`[Email] Ethereal user: ${testAccount.user}`);

    const transport: MailTransport = {
      transporter,
      from: `"${appName()}" <${testAccount.user}>`,
      mode: "ethereal",
    };
    globalForMail.__cinebookMail = transport;
    return transport;
  })();

  try {
    return await globalForMail.__cinebookMailPromise;
  } finally {
    globalForMail.__cinebookMailPromise = undefined;
  }
}

async function sendMail(options: {
  to: string;
  subject: string;
  text: string;
  html: string;
}) {
  if (!options.to?.trim()) {
    return { sent: false as const, reason: "No email" };
  }

  try {
    const { transporter, from, mode } = await getMailTransport();
    const info = await transporter.sendMail({
      from,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });

    const preview = nodemailer.getTestMessageUrl(info);
    if (mode === "ethereal" && preview) {
      console.log(`[Email] Preview (open in browser): ${preview}`);
    } else {
      console.log(`[Email] Sent via SMTP to ${options.to}: ${options.subject}`);
    }

    return {
      sent: true as const,
      mode,
      previewUrl: preview || undefined,
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    console.error("[Email] Send failed:", msg);
    console.log({
      to: options.to,
      subject: options.subject,
      text: options.text,
    });
    return { sent: false as const, reason: msg };
  }
}

function buildAuthSuccessEmail(options: {
  name: string;
  email: string;
  kind: AuthEmailKind;
}) {
  const brand = appName();
  const title =
    options.kind === "signup"
      ? "Welcome — account created successfully"
      : "Login successful";
  const intro =
    options.kind === "signup"
      ? `Hi ${options.name || "there"}, your ${brand} account was created successfully.`
      : `Hi ${options.name || "there"}, you just signed in to ${brand} successfully.`;

  const text = [
    title,
    "",
    intro,
    "",
    `Email: ${options.email}`,
    `Time: ${new Date().toUTCString()}`,
    "",
    "If this wasn't you, please change your password or contact support.",
    "",
    `— ${brand}`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#1a1408">
      <h1 style="color:#c4841f">${title}</h1>
      <p>${intro}</p>
      <p><strong>Email:</strong> ${options.email}<br/>
      <strong>Time:</strong> ${new Date().toUTCString()}</p>
      <p style="color:#666">If this wasn't you, please secure your account.</p>
      <p>— ${brand}</p>
    </div>
  `;

  return { subject: `${brand}: ${title}`, text, html };
}

export async function sendAuthSuccessEmail(options: {
  to: string;
  name?: string | null;
  kind: AuthEmailKind;
}) {
  const { subject, text, html } = buildAuthSuccessEmail({
    name: options.name || "there",
    email: options.to,
    kind: options.kind,
  });
  return sendMail({ to: options.to, subject, text, html });
}

export async function sendPasswordResetEmail(options: {
  to: string;
  name?: string | null;
  resetUrl: string;
}) {
  const brand = appName();
  const subject = `${brand}: Reset your password`;
  const text = [
    `Hi ${options.name || "there"},`,
    "",
    "We received a request to reset your CineBook password.",
    "Open this link to choose a new password (expires in 1 hour):",
    options.resetUrl,
    "",
    "If you didn't ask for this, you can ignore this email.",
    "",
    `— ${brand}`,
  ].join("\n");

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;color:#1a1408">
      <h1 style="color:#c4841f">Reset your password</h1>
      <p>Hi ${options.name || "there"},</p>
      <p>We received a request to reset your CineBook password.</p>
      <p><a href="${options.resetUrl}" style="display:inline-block;background:#e8a838;color:#1a1408;padding:12px 18px;text-decoration:none;font-weight:bold;border-radius:4px">Reset password</a></p>
      <p style="color:#666;font-size:13px">This link expires in 1 hour. If you didn't ask for this, ignore this email.</p>
      <p>— ${brand}</p>
    </div>
  `;

  return sendMail({ to: options.to, subject, text, html });
}
