import Link from "next/link";
import { forgotPasswordAction } from "@/app/actions";
import { FormWithState } from "@/components/FormWithState";

export const dynamic = "force-dynamic";

export default function ForgotPasswordPage() {
  return (
    <div className="auth-panel mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-28">
      <h1 className="font-display text-5xl tracking-wide text-amber">
        Forgot password
      </h1>
      <p className="mt-2 text-muted">
        Enter your account email and we&apos;ll send a reset link.
      </p>

      <FormWithState action={forgotPasswordAction} className="mt-8">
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
        <button type="submit" className="btn btn-primary w-full">
          Send reset link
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
