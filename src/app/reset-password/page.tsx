import Link from "next/link";
import { resetPasswordAction } from "@/app/actions";
import { FormWithState } from "@/components/FormWithState";
import { PasswordInput } from "@/components/PasswordInput";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  if (!hasSupabaseEnv()) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-28">
        <h1 className="font-display text-5xl tracking-wide text-amber">
          Setup needed
        </h1>
        <p className="mt-3 text-muted">
          Supabase environment variables are missing. Add them in Vercel
          Settings → Environment Variables, then redeploy.
        </p>
        <Link href="/" className="btn btn-primary mt-8 w-fit">
          Back home
        </Link>
      </div>
    );
  }

  let user = null;
  try {
    const supabase = await createClient();
    const result = await supabase.auth.getUser();
    user = result.data.user;
  } catch {
    user = null;
  }

  if (!user) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-28">
        <h1 className="font-display text-5xl tracking-wide text-amber">
          Invalid link
        </h1>
        <p className="mt-3 text-muted">
          This password reset link is missing, invalid, or expired. Open the
          link from your email again, or request a new one.
        </p>
        <Link href="/forgot-password" className="btn btn-primary mt-8 w-fit">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-28">
      <h1 className="font-display text-5xl tracking-wide text-amber">
        New password
      </h1>
      <p className="mt-2 text-muted">Choose a new password for your account.</p>

      <FormWithState action={resetPasswordAction} className="mt-8">
        <PasswordInput
          id="password"
          name="password"
          label="New password"
          required
          minLength={6}
          autoComplete="new-password"
        />
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          label="Confirm password"
          required
          minLength={6}
          autoComplete="new-password"
        />
        <button type="submit" className="btn btn-primary w-full">
          Update password
        </button>
      </FormWithState>

      <p className="mt-6 text-sm text-muted">
        <Link href="/login" className="text-amber hover:underline">
          Back to log in
        </Link>
      </p>
    </div>
  );
}
