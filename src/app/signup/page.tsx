import Link from "next/link";
import { signupAction } from "@/app/actions";
import { FormWithState } from "@/components/FormWithState";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { PasswordInput } from "@/components/PasswordInput";
import { PhoneInput } from "@/components/PhoneInput";
import { isGoogleAuthEnabled } from "@/lib/google-auth";

export const dynamic = "force-dynamic";

export default function SignupPage() {
  const googleOn = isGoogleAuthEnabled();

  return (
    <div className="auth-panel mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-28">
      <p className="font-display text-sm tracking-[0.35em] text-amber/80">
        CINEBOOK
      </p>
      <h1 className="mt-2 font-display text-5xl tracking-wide text-amber md:text-6xl">
        Join CineBook
      </h1>
      <p className="mt-3 text-muted">
        Create an account to book seats. You&apos;ll get a confirmation email
        after signup.
      </p>

      {googleOn && (
        <div className="mt-8 space-y-4">
          <GoogleSignInButton
            callbackUrl="/?auth=signup"
            label="Sign up with Google"
          />
          <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-muted">
            <span className="h-px flex-1 bg-line" />
            or email
            <span className="h-px flex-1 bg-line" />
          </div>
        </div>
      )}

      <FormWithState action={signupAction} className={googleOn ? "mt-4" : "mt-8"}>
        <div className="field">
          <label className="label" htmlFor="name">
            Name
          </label>
          <input id="name" name="name" required className="input" />
        </div>
        <div className="field">
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" name="email" type="email" required className="input" />
        </div>
        <PhoneInput name="phone" required />
        <PasswordInput
          id="password"
          name="password"
          label="Password"
          required
          minLength={6}
          autoComplete="new-password"
        />
        <button type="submit" className="btn btn-primary w-full">
          Create account
        </button>
      </FormWithState>

      <p className="mt-6 text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="text-amber hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
