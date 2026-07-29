import { formatMoney, formatPkr, paisaToPkr } from "@/lib/utils";

export function easypaisaAccount() {
  return process.env.EASYPAISA_ACCOUNT?.trim() || "03113771195";
}

export function easypaisaAccountName() {
  return process.env.EASYPAISA_ACCOUNT_NAME?.trim() || "CineBook";
}

/** 20 minutes to complete payment after OTP */
export const PAYMENT_TTL_MS = 20 * 60 * 1000;

export function paymentExpiresAt(from = new Date()): Date {
  return new Date(from.getTime() + PAYMENT_TTL_MS);
}

export function centsToPkr(totalCents: number) {
  return paisaToPkr(totalCents);
}

export function formatPaymentAmount(totalCents: number) {
  return formatMoney(totalCents);
}

export function formatPaymentPkr(totalPkr: number) {
  return formatPkr(totalPkr);
}
