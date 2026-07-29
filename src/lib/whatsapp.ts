import {
  isPersonalWhatsAppReady,
  sendPersonalWhatsAppText,
} from "@/lib/whatsapp-personal";
import {
  getRemoteWhatsAppBot,
  remoteWhatsAppSend,
} from "@/lib/whatsapp-remote";

export const WHATSAPP_BOT_NUMBER =
  process.env.WHATSAPP_BOT_DISPLAY?.trim() || "+923113771195";

export type WhatsAppResult = {
  sent: boolean;
  mode: "personal" | "console";
  message: string;
  error?: string;
};

function normalizePhone(phone: string) {
  return phone.replace(/[^\d+]/g, "");
}

export function normalizeDisplayPhone(phone: string) {
  let digits = phone.replace(/[^\d+]/g, "");
  // Local PK 03xx → +923xx
  if (/^03\d{9}$/.test(digits.replace("+", ""))) {
    digits = `+92${digits.replace("+", "").slice(1)}`;
  }
  if (!digits.startsWith("+")) digits = `+${digits}`;
  return digits;
}

/**
 * Personal WhatsApp Web bot (no Meta Business registration).
 * On Vercel, messages go to the Railway bot via WHATSAPP_BOT_URL.
 */
export async function sendWhatsAppMessage(options: {
  to: string;
  body: string;
}): Promise<WhatsAppResult> {
  const { to, body } = options;

  if (!to?.trim()) {
    return {
      sent: false,
      mode: "console",
      message: body,
      error: "No phone number",
    };
  }

  if (getRemoteWhatsAppBot()) {
    const result = await remoteWhatsAppSend({ to, body });
    if (result.ok) {
      return { sent: true, mode: "personal", message: body };
    }
    console.error("[WhatsApp] Remote bot send failed:", result.error);
    console.log({ from: WHATSAPP_BOT_NUMBER, to, body });
    return {
      sent: false,
      mode: "console",
      message: body,
      error: result.error,
    };
  }

  if (isPersonalWhatsAppReady()) {
    const result = await sendPersonalWhatsAppText({ to, body });
    if (result.ok) {
      return { sent: true, mode: "personal", message: body };
    }
    console.error("[WhatsApp] Personal bot send failed:", result.error);
    console.log({ from: WHATSAPP_BOT_NUMBER, to, body });
    return {
      sent: false,
      mode: "console",
      message: body,
      error: result.error,
    };
  }

  // Attempt restore if session files exist (local only)
  const restored = await sendPersonalWhatsAppText({ to, body });
  if (restored.ok) {
    return { sent: true, mode: "personal", message: body };
  }

  console.log(
    `[WhatsApp fallback] Bot ${WHATSAPP_BOT_NUMBER} not linked — message logged`,
  );
  console.log({ to, body });
  return {
    sent: false,
    mode: "console",
    message: body,
    error: restored.error,
  };
}

export function formatOtpWhatsAppMessage(otp: string) {
  return [
    "CineBook",
    "",
    "Your booking verification code is:",
    otp,
    "",
    "This OTP expires in 10 minutes.",
    "Do not share this code with anyone.",
  ].join("\n");
}

export type BookingConfirmationPayload = {
  to: string;
  bookingId: string;
  userName: string;
  movieName: string;
  theatreName: string;
  date: string;
  time: string;
  seats: string[];
  totalCents: number;
  totalPkr?: number;
  transactionId?: string;
  status: string;
};

export function formatBookingConfirmationMessage(
  payload: BookingConfirmationPayload,
) {
  const totalPkr =
    payload.totalPkr ?? Math.round(payload.totalCents / 100);
  const lines = [
    "Booking Confirmation",
    "",
    `Customer Name: ${payload.userName}`,
    `Movie Name: ${payload.movieName}`,
    `Theatre Name: ${payload.theatreName}`,
    `Date: ${payload.date}`,
    `Time: ${payload.time}`,
    `Seat Number(s): ${payload.seats.join(", ")}`,
    `Booking ID: ${payload.bookingId}`,
    `Total Amount: Rs ${totalPkr}`,
    `Booking Status: ${payload.status}`,
  ];
  if (payload.transactionId) {
    lines.push(`Easypaisa TID: ${payload.transactionId}`);
  }
  lines.push("", "— CineBook");
  return lines.join("\n");
}

export function formatPaymentInstructionMessage(options: {
  totalPkr: number;
  account: string;
  movieName: string;
  seats: string[];
}) {
  return [
    "CineBook — Complete payment",
    "",
    `Movie: ${options.movieName}`,
    `Seats: ${options.seats.join(", ")}`,
    `Amount to pay: Rs ${options.totalPkr}`,
    "",
    `Send Rs ${options.totalPkr} via Easypaisa to:`,
    options.account,
    "",
    "You can pay from Easypaisa, JazzCash, or any bank transfer to this Easypaisa account.",
    "After paying, open the payment page and enter your Transaction ID to get your ticket.",
    "",
    "— CineBook",
  ].join("\n");
}

export async function sendOtpWhatsApp(options: {
  to: string;
  otp: string;
}): Promise<WhatsAppResult> {
  return sendWhatsAppMessage({
    to: options.to,
    body: formatOtpWhatsAppMessage(options.otp),
  });
}

export async function sendPaymentInstructionWhatsApp(options: {
  to: string;
  totalPkr: number;
  account: string;
  movieName: string;
  seats: string[];
}): Promise<WhatsAppResult> {
  return sendWhatsAppMessage({
    to: options.to,
    body: formatPaymentInstructionMessage(options),
  });
}

export async function sendBookingConfirmationWhatsApp(
  payload: BookingConfirmationPayload,
): Promise<WhatsAppResult> {
  return sendWhatsAppMessage({
    to: payload.to,
    body: formatBookingConfirmationMessage(payload),
  });
}

export function whatsappShareUrl(payload: {
  to: string;
  movieTitle: string;
  showtime: string;
  seats: string[];
  bookingId: string;
  totalCents: number;
  totalPkr?: number;
  transactionId?: string;
  userName?: string;
  theatreName?: string;
}) {
  const text = formatBookingConfirmationMessage({
    to: payload.to,
    bookingId: payload.bookingId,
    userName: payload.userName || "",
    movieName: payload.movieTitle,
    theatreName: payload.theatreName || "",
    date: payload.showtime,
    time: "",
    seats: payload.seats,
    totalCents: payload.totalCents,
    totalPkr: payload.totalPkr,
    transactionId: payload.transactionId,
    status: "Confirmed",
  });
  const phone = normalizePhone(payload.to).replace(/^\+/, "");
  if (phone) {
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  }
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
