import Link from "next/link";
import { loginAction } from "@/app/actions";
import { FormWithState } from "@/components/FormWithState";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { PasswordInput } from "@/components/PasswordInput";
import { isGoogleAuthEnabled } from "@/lib/google-auth";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ callbackUrl?: string }> };

export default async function LoginPage({ searchParams }: Props) {
  const { callbackUrl } = await searchParams;
  const googleOn = isGoogleAuthEnabled();

  return (
    <div className="auth-panel mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-28">
      <p className="font-display text-sm tracking-[0.35em] text-amber/80">
        CINEBOOK
      </p>
      <h1 className="mt-2 font-display text-5xl tracking-wide text-amber md:text-6xl">
        Welcome back
      </h1>
      <p className="mt-3 text-muted">
        Log in to book seats. A confirmation email is sent after successful
        login.
      </p>

      {googleOn && (
        <div className="mt-8 space-y-4">
          <GoogleSignInButton
            callbackUrl="/?auth=login"
            label="Continue with Google"
          />
          <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-muted">
            <span className="h-px flex-1 bg-line" />
            or email
            <span className="h-px flex-1 bg-line" />
          </div>
        </div>
      )}

      <FormWithState action={loginAction} className={googleOn ? "mt-4" : "mt-8"}>
        <input type="hidden" name="callbackUrl" value={callbackUrl || "/"} />
        <div className="field">
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="input"
            placeholder="you@gmail.com"
          />
        </div>
        <PasswordInput
          id="password"
          name="password"
          label="Password"
          required
          minLength={6}
          autoComplete="current-password"
        />
        <div className="mb-4 text-right">
          <Link
            href="/forgot-password"
            className="text-sm text-amber hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <button type="submit" className="btn btn-primary w-full">
          Log in
        </button>
      </FormWithState>

      <p className="mt-6 text-sm text-muted">
        No account?{" "}
        <Link href="/signup" className="text-amber hover:underline">
          Sign up
        </Link>
      </p>
      <p className="mt-4 text-xs text-muted/80">
        Demo: demo@cinebook.local / user123 · Admin: admin@cinebook.local /
        admin123
      </p>
    </div>
  );
}
