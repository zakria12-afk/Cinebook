"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

const MESSAGES: Record<string, string> = {
  login: "Login successful — welcome back to CineBook.",
  signup: "Sign up successful — welcome to CineBook.",
};

export function AuthSuccessToast() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const kind = searchParams.get("auth");
  const message = kind ? MESSAGES[kind] : null;
  const [visible, setVisible] = useState(Boolean(message));

  useEffect(() => {
    if (!message) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const hide = window.setTimeout(() => setVisible(false), 4200);
    const clean = window.setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("auth");
      const qs = params.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }, 4500);
    return () => {
      window.clearTimeout(hide);
      window.clearTimeout(clean);
    };
  }, [message, pathname, router, searchParams]);

  if (!message || !visible) return null;

  return (
    <div
      className="auth-toast pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4 md:top-24"
      role="status"
      aria-live="polite"
    >
      <div className="auth-toast-inner pointer-events-auto max-w-md rounded border border-success/40 bg-bg-elevated/95 px-5 py-3 text-center text-sm text-fg shadow-lg backdrop-blur">
        <p className="font-medium text-success">{message}</p>
        <p className="mt-1 text-xs text-muted">
          A confirmation email was sent. If you use test SMTP, open the preview
          URL in the server console.
        </p>
      </div>
    </div>
  );
}
