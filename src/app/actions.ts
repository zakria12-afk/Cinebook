"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin, requireUser } from "@/lib/session";
import { sendAuthSuccessEmail } from "@/lib/email";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAppUrl } from "@/lib/supabase/env";
import { ensureAppUser } from "@/lib/users";
import { uploadPoster } from "@/lib/storage";
import {
  normalizeDisplayPhone,
  sendBookingConfirmationWhatsApp,
  sendOtpWhatsApp,
  sendPaymentInstructionWhatsApp,
  WHATSAPP_BOT_NUMBER,
} from "@/lib/whatsapp";
import { formatShowDate, formatShowTime, paisaToPkr } from "@/lib/utils";
import {
  generateOtp,
  hashOtp,
  isOtpExpired,
  MAX_ATTEMPTS,
  otpExpiresAt,
  verifyOtpHash,
} from "@/lib/otp";
import {
  easypaisaAccount,
  paymentExpiresAt,
} from "@/lib/payment";

const signupSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8),
  password: z.string().min(6),
});

export type ActionState = {
  error?: string;
  success?: string;
};

export async function googleSignInAction(formData: FormData) {
  const callbackUrl = String(formData.get("callbackUrl") || "/?auth=login");
  const supabase = await createClient();
  const origin = getAppUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(callbackUrl)}`,
    },
  });
  if (error || !data.url) {
    redirect("/login?error=google");
  }
  redirect(data.url);
}

export async function signupAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = signupSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Please fill in all fields correctly." };
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "An account with this email already exists." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: parsed.data.password,
    options: {
      data: {
        name: parsed.data.name,
        phone: parsed.data.phone,
      },
      emailRedirectTo: `${getAppUrl()}/auth/callback?next=${encodeURIComponent("/?auth=signup")}`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  if (!data.user) {
    return { error: "Sign-up failed. Please try again." };
  }

  // Confirm email immediately via admin when possible (local/dev UX)
  try {
    const admin = createAdminClient();
    await admin.auth.admin.updateUserById(data.user.id, {
      email_confirm: true,
      app_metadata: { role: "USER" },
    });
  } catch {
    // Ignore if service role unavailable
  }

  await prisma.user.create({
    data: {
      id: data.user.id,
      name: parsed.data.name,
      email,
      phone: parsed.data.phone,
      role: "USER",
    },
  });

  // If session not returned (email confirm required), sign in explicitly
  if (!data.session) {
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    });
    if (signInError) {
      return {
        error:
          "Account created. Confirm your email (or disable email confirm in Supabase), then log in.",
      };
    }
  }

  await sendAuthSuccessEmail({
    to: email,
    name: parsed.data.name,
    kind: "signup",
  });

  redirect("/?auth=signup");
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = String(formData.get("email") || "").toLowerCase();
  const password = String(formData.get("password") || "");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return { error: "Invalid email or password." };
  }

  try {
    const appUser = await ensureAppUser(data.user);
    await sendAuthSuccessEmail({
      to: appUser.email,
      name: appUser.name,
      kind: "login",
    });
  } catch (e) {
    await supabase.auth.signOut();
    if (e instanceof Error && e.message === "ACCOUNT_DISABLED") {
      return { error: "This account has been deactivated." };
    }
    return { error: "Could not load your profile." };
  }

  redirect("/?auth=login");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function forgotPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();

  if (!z.string().email().safeParse(email).success) {
    return { error: "Enter a valid email address." };
  }

  const genericSuccess =
    "If an account exists for that email, we sent a password reset link. Check your inbox.";

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${getAppUrl()}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
  });

  return { success: genericSuccess };
}

export async function resetPasswordAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const password = String(formData.get("password") || "");
  const confirm = String(formData.get("confirmPassword") || "");

  if (password.length < 6) {
    return { error: "Password must be at least 6 characters." };
  }
  if (password !== confirm) {
    return { error: "Passwords do not match." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: "Reset session expired. Request a new password reset link.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return { error: error.message };
  }

  redirect("/?auth=login");
}

export async function updateProfileAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const name = String(formData.get("name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();

  if (name.length < 2) return { error: "Name must be at least 2 characters." };

  await prisma.user.update({
    where: { id: user.id },
    data: {
      name,
      phone: phone ? normalizeDisplayPhone(phone) : "",
    },
  });

  const supabase = await createClient();
  await supabase.auth.updateUser({
    data: { name, phone: phone ? normalizeDisplayPhone(phone) : "" },
  });

  revalidatePath("/");
  revalidatePath("/account/profile");
  return { success: "Profile updated." };
}

export async function requestBookingOtpAction(formData: FormData) {
  const user = await requireUser();
  const showtimeId = String(formData.get("showtimeId") || "");
  const seatsRaw = String(formData.get("seats") || "");
  const phoneRaw = String(formData.get("phone") || "");
  const seats = seatsRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (!showtimeId || seats.length === 0) {
    redirect(`/showtimes/${showtimeId}/seats?error=select`);
  }

  const phone = normalizeDisplayPhone(phoneRaw);
  if (!phoneRaw.trim() || phone.replace(/\D/g, "").length < 8) {
    redirect(`/showtimes/${showtimeId}/seats?error=phone`);
  }

  const showtime = await prisma.showtime.findUnique({
    where: { id: showtimeId },
    include: { movie: true },
  });
  if (!showtime) redirect("/");

  await prisma.pendingBooking.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });

  const totalCents = seats.length * showtime.priceCents;
  const totalPkr = paisaToPkr(totalCents);
  const otp = generateOtp();
  const otpHash = hashOtp(otp);

  let pendingId = "";
  try {
    const pending = await prisma.$transaction(async (tx) => {
      await tx.pendingBooking.deleteMany({
        where: { userId: user.id, showtimeId },
      });

      const created = await tx.pendingBooking.create({
        data: {
          userId: user.id,
          showtimeId,
          phone,
          seatsJson: JSON.stringify(seats),
          totalCents,
          totalPkr,
          otpHash,
          expiresAt: otpExpiresAt(),
          holds: {
            create: seats.map((seatLabel) => ({
              showtimeId,
              seatLabel,
            })),
          },
        },
      });

      return created;
    });
    pendingId = pending.id;
  } catch {
    redirect(`/showtimes/${showtimeId}/seats?error=taken`);
  }

  const sent = await sendOtpWhatsApp({
    to: phone,
    otp,
  });

  if (!sent.sent) {
    console.log(
      `[OTP] Bot ${WHATSAPP_BOT_NUMBER} → ${phone}: ${otp} (not delivered — link personal WhatsApp in Admin)`,
    );
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { phone },
  });

  revalidatePath(`/showtimes/${showtimeId}/seats`);
  redirect(
    `/bookings/verify/${pendingId}?wa=${sent.sent ? "sent" : "pending"}`,
  );
}

export async function verifyBookingOtpAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const pendingId = String(formData.get("pendingId") || "");
  const otp = String(formData.get("otp") || "").trim();

  if (!/^\d{6}$/.test(otp)) {
    return { error: "Enter the 6-digit code from WhatsApp." };
  }

  const pending = await prisma.pendingBooking.findUnique({
    where: { id: pendingId },
    include: {
      showtime: { include: { movie: true } },
      user: true,
    },
  });

  if (!pending || pending.userId !== user.id) {
    return { error: "This booking request was not found." };
  }

  if (isOtpExpired(pending.expiresAt)) {
    await prisma.pendingBooking.delete({ where: { id: pending.id } });
    return {
      error: "OTP expired. Go back and book again to get a new code.",
    };
  }

  if (pending.attempts >= MAX_ATTEMPTS) {
    await prisma.pendingBooking.delete({ where: { id: pending.id } });
    return {
      error: "Too many incorrect attempts. Please book again.",
    };
  }

  if (!verifyOtpHash(otp, pending.otpHash)) {
    await prisma.pendingBooking.update({
      where: { id: pending.id },
      data: { attempts: pending.attempts + 1 },
    });
    const left = MAX_ATTEMPTS - pending.attempts - 1;
    return {
      error:
        left > 0
          ? `Incorrect OTP. ${left} attempt${left === 1 ? "" : "s"} left.`
          : "Incorrect OTP. Please book again.",
    };
  }

  // OTP OK — hold seats for payment window (do not confirm yet)
  await prisma.pendingBooking.update({
    where: { id: pending.id },
    data: {
      otpVerifiedAt: new Date(),
      expiresAt: paymentExpiresAt(),
    },
  });

  revalidatePath(`/bookings/pay/${pending.id}`);
  redirect(`/bookings/pay/${pending.id}`);
}

export async function submitEasypaisaPaymentAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const pendingId = String(formData.get("pendingId") || "");
  const transactionId = String(formData.get("transactionId") || "")
    .trim()
    .replace(/\s+/g, "");

  if (transactionId.length < 5) {
    return {
      error: "Enter the Easypaisa Transaction ID from your payment receipt.",
    };
  }

  const pending = await prisma.pendingBooking.findUnique({
    where: { id: pendingId },
    include: {
      showtime: { include: { movie: true } },
      user: true,
    },
  });

  if (!pending || pending.userId !== user.id) {
    return { error: "This booking request was not found." };
  }

  if (!pending.otpVerifiedAt) {
    return { error: "Verify WhatsApp OTP before paying." };
  }

  if (isOtpExpired(pending.expiresAt)) {
    await prisma.pendingBooking.delete({ where: { id: pending.id } });
    return {
      error: "Payment window expired. Go back and book again.",
    };
  }

  const seats = JSON.parse(pending.seatsJson) as string[];
  const account = easypaisaAccount();
  const totalPkr = pending.totalPkr || paisaToPkr(pending.totalCents);
  const paidAt = new Date();

  let bookingId = "";
  try {
    const booking = await prisma.$transaction(async (tx) => {
      const created = await tx.booking.create({
        data: {
          userId: user.id,
          showtimeId: pending.showtimeId,
          phone: pending.phone,
          totalCents: pending.totalCents,
          totalPkr,
          status: "CONFIRMED",
          paymentMethod: "EASYPAISA",
          paymentAccount: account,
          transactionId,
          paymentStatus: "PAID",
          paidAt,
        },
      });

      await tx.bookedSeat.createMany({
        data: seats.map((seatLabel) => ({
          bookingId: created.id,
          showtimeId: pending.showtimeId,
          seatLabel,
        })),
      });

      await tx.pendingBooking.delete({ where: { id: pending.id } });
      return created;
    });
    bookingId = booking.id;
  } catch {
    return {
      error: "Seats are no longer available. Please choose seats again.",
    };
  }

  const notify = await sendBookingConfirmationWhatsApp({
    to: pending.phone,
    bookingId,
    userName: pending.user.name,
    movieName: pending.showtime.movie.title,
    theatreName: pending.showtime.hall,
    date: formatShowDate(pending.showtime.startsAt),
    time: formatShowTime(pending.showtime.startsAt),
    seats,
    totalCents: pending.totalCents,
    totalPkr,
    transactionId,
    status: "Confirmed — Paid via Easypaisa",
  });

  revalidatePath("/bookings");
  revalidatePath("/admin/bookings");
  revalidatePath(`/showtimes/${pending.showtimeId}/seats`);
  redirect(
    `/bookings/${bookingId}?wa=${notify.sent ? "sent" : "pending"}&via=${notify.mode}`,
  );
}

export async function sendPendingPaymentInstructionAction(pendingId: string) {
  const user = await requireUser();
  const pending = await prisma.pendingBooking.findUnique({
    where: { id: pendingId },
    include: { showtime: { include: { movie: true } } },
  });
  if (!pending || pending.userId !== user.id) return { sent: false };
  if (!pending.otpVerifiedAt) return { sent: false };
  if (pending.paymentWaSent) return { sent: true };

  const seats = JSON.parse(pending.seatsJson) as string[];
  const totalPkr = pending.totalPkr || paisaToPkr(pending.totalCents);
  const result = await sendPaymentInstructionWhatsApp({
    to: pending.phone,
    totalPkr,
    account: easypaisaAccount(),
    movieName: pending.showtime.movie.title,
    seats,
  });

  if (result.sent) {
    await prisma.pendingBooking.update({
      where: { id: pendingId },
      data: { paymentWaSent: true },
    });
  }

  return { sent: result.sent };
}

export async function resendBookingOtpAction(formData: FormData) {
  const user = await requireUser();
  const pendingId = String(formData.get("pendingId") || "");

  const pending = await prisma.pendingBooking.findUnique({
    where: { id: pendingId },
    include: { user: true },
  });

  if (!pending || pending.userId !== user.id) {
    redirect("/");
  }

  if (isOtpExpired(pending.expiresAt)) {
    await prisma.pendingBooking.delete({ where: { id: pending.id } });
    redirect(`/showtimes/${pending.showtimeId}/seats?error=expired`);
  }

  const otp = generateOtp();
  await prisma.pendingBooking.update({
    where: { id: pending.id },
    data: {
      otpHash: hashOtp(otp),
      attempts: 0,
      expiresAt: otpExpiresAt(),
    },
  });

  const sent = await sendOtpWhatsApp({
    to: pending.phone,
    otp,
  });

  if (!sent.sent) {
    console.log(
      `[OTP resent] Bot ${WHATSAPP_BOT_NUMBER} → ${pending.phone}: ${otp}`,
    );
  }

  redirect(
    `/bookings/verify/${pending.id}?wa=${sent.sent ? "sent" : "pending"}&resent=1`,
  );
}

// ——— Admin actions ———

export async function upsertMovieAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const posterFile = formData.get("posterFile");
  let posterUrl = String(formData.get("posterUrl") || "").trim();

  if (posterFile instanceof File && posterFile.size > 0) {
    try {
      posterUrl = await uploadPoster(posterFile, id || "new");
    } catch (e) {
      return {
        error:
          e instanceof Error
            ? `Poster upload failed: ${e.message}`
            : "Poster upload failed.",
      };
    }
  }

  const data = {
    title: String(formData.get("title") || "").trim(),
    description: String(formData.get("description") || "").trim(),
    posterUrl,
    durationMins: Number(formData.get("durationMins") || 0),
    genre: String(formData.get("genre") || "").trim(),
    rating: String(formData.get("rating") || "").trim(),
    isActive: formData.get("isActive") === "on",
  };

  if (!data.title || !data.posterUrl || !data.durationMins) {
    return {
      error: "Title, poster (URL or file upload), and duration are required.",
    };
  }

  if (id) {
    await prisma.movie.update({ where: { id }, data });
  } else {
    await prisma.movie.create({ data });
  }

  revalidatePath("/admin/movies");
  revalidatePath("/");
  redirect("/admin/movies");
}

export async function deleteMovieAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  await prisma.movie.delete({ where: { id } });
  revalidatePath("/admin/movies");
  revalidatePath("/");
}

export async function createShowtimeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireAdmin();
  const movieId = String(formData.get("movieId") || "");
  const startsAt = String(formData.get("startsAt") || "");
  const hall = String(formData.get("hall") || "Hall A");
  const priceCents = Math.round(Number(formData.get("price") || 0) * 100);
  const rows = Number(formData.get("rows") || 8);
  const cols = Number(formData.get("cols") || 10);

  if (!movieId || !startsAt || !priceCents) {
    return { error: "Movie, start time, and price are required." };
  }

  await prisma.showtime.create({
    data: {
      movieId,
      startsAt: new Date(startsAt),
      hall,
      priceCents,
      rows,
      cols,
    },
  });

  revalidatePath("/admin/showtimes");
  revalidatePath(`/movies/${movieId}`);
  redirect("/admin/showtimes");
}

export async function deleteShowtimeAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  await prisma.showtime.delete({ where: { id } });
  revalidatePath("/admin/showtimes");
}

export async function cancelBookingAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const booking = await prisma.booking.findUnique({
    where: { id },
    select: { showtimeId: true },
  });
  await prisma.$transaction(async (tx) => {
    await tx.bookedSeat.deleteMany({ where: { bookingId: id } });
    await tx.booking.update({
      where: { id },
      data: { status: "CANCELLED" },
    });
  });
  revalidatePath("/admin/bookings");
  revalidatePath("/bookings");
  if (booking?.showtimeId) {
    revalidatePath(`/showtimes/${booking.showtimeId}/seats`);
  }
}

export async function toggleUserActiveAction(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") || "");
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.role === "ADMIN") return;
  await prisma.user.update({
    where: { id },
    data: { isActive: !user.isActive },
  });
  revalidatePath("/admin/users");
}
