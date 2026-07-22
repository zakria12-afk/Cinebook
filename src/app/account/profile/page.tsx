import Link from "next/link";
import { updateProfileAction } from "@/app/actions";
import { FormWithState } from "@/components/FormWithState";
import { PhoneInput } from "@/components/PhoneInput";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const sessionUser = await requireUser();
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: sessionUser.id },
  });

  return (
    <div className="mx-auto w-full max-w-lg px-5 py-28 md:px-8">
      <p className="text-sm uppercase tracking-[0.25em] text-amber">Account</p>
      <h1 className="mt-2 font-display text-5xl tracking-wide">Your profile</h1>
      <p className="mt-2 text-muted">
        Signed in as <span className="text-fg">{user.email}</span>
        {user.role === "ADMIN" ? " · Admin" : ""}
      </p>

      <FormWithState action={updateProfileAction} className="mt-8">
        <div className="field">
          <label className="label" htmlFor="name">
            Name
          </label>
          <input
            id="name"
            name="name"
            required
            className="input"
            defaultValue={user.name}
          />
        </div>
        <PhoneInput
          name="phone"
          label="WhatsApp phone"
          defaultValue={user.phone || ""}
        />
        <button type="submit" className="btn btn-primary">
          Save profile
        </button>
      </FormWithState>

      <div className="mt-8 flex flex-wrap gap-4 text-sm">
        <Link href="/bookings" className="text-amber hover:underline">
          My bookings
        </Link>
        <Link href="/account/whatsapp" className="text-amber hover:underline">
          WhatsApp bot status
        </Link>
        <Link href="/reset-password" className="text-muted hover:text-amber">
          Change password
        </Link>
      </div>
    </div>
  );
}
