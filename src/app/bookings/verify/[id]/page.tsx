import { notFound, redirect } from "next/navigation";
import { OtpVerifyForm } from "@/components/OtpVerifyForm";
import { prisma } from "@/lib/db";
import { isOtpExpired } from "@/lib/otp";
import { requireUser } from "@/lib/session";
import { formatShowtime } from "@/lib/utils";
import { canSendWhatsApp } from "@/lib/whatsapp-ready";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ wa?: string; resent?: string }>;
};

export default async function VerifyBookingPage({
  params,
  searchParams,
}: Props) {
  const user = await requireUser();
  const { id } = await params;
  const { wa, resent } = await searchParams;

  const pending = await prisma.pendingBooking.findUnique({
    where: { id },
    include: { showtime: { include: { movie: true } } },
  });

  if (!pending || pending.userId !== user.id) notFound();

  if (isOtpExpired(pending.expiresAt)) {
    await prisma.pendingBooking.delete({ where: { id: pending.id } });
    redirect(`/showtimes/${pending.showtimeId}/seats?error=expired`);
  }

  const seats = JSON.parse(pending.seatsJson) as string[];
  const bot = await canSendWhatsApp();

  return (
    <OtpVerifyForm
      pendingId={pending.id}
      phone={pending.phone}
      movieTitle={pending.showtime.movie.title}
      showLabel={`${formatShowtime(pending.showtime.startsAt)} · ${pending.showtime.hall}`}
      seats={seats.sort()}
      waStatus={wa}
      resent={resent === "1"}
      botReady={bot.ready}
    />
  );
}
