import { notFound, redirect } from "next/navigation";
import { sendPendingPaymentInstructionAction } from "@/app/actions";
import { EasypaisaPayForm } from "@/components/EasypaisaPayForm";
import { prisma } from "@/lib/db";
import { isOtpExpired } from "@/lib/otp";
import { easypaisaAccount } from "@/lib/payment";
import { requireUser } from "@/lib/session";
import { formatMoney, formatShowtime, paisaToPkr } from "@/lib/utils";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function PayBookingPage({ params }: Props) {
  const user = await requireUser();
  const { id } = await params;

  const pending = await prisma.pendingBooking.findUnique({
    where: { id },
    include: { showtime: { include: { movie: true } } },
  });

  if (!pending || pending.userId !== user.id) notFound();

  if (!pending.otpVerifiedAt) {
    redirect(`/bookings/verify/${pending.id}`);
  }

  if (isOtpExpired(pending.expiresAt)) {
    await prisma.pendingBooking.delete({ where: { id: pending.id } });
    redirect(`/showtimes/${pending.showtimeId}/seats?error=expired`);
  }

  const seats = JSON.parse(pending.seatsJson) as string[];
  const totalPkr = pending.totalPkr || paisaToPkr(pending.totalCents);
  const account = easypaisaAccount();

  let waSent = pending.paymentWaSent;
  if (!waSent) {
    const result = await sendPendingPaymentInstructionAction(pending.id);
    waSent = result.sent || pending.paymentWaSent;
  }

  return (
    <EasypaisaPayForm
      pendingId={pending.id}
      account={account}
      totalPkr={totalPkr}
      amountLabel={formatMoney(pending.totalCents)}
      movieTitle={pending.showtime.movie.title}
      showLabel={`${formatShowtime(pending.showtime.startsAt)} · ${pending.showtime.hall}`}
      seats={seats.sort()}
      phone={pending.phone}
      waSent={waSent}
    />
  );
}
