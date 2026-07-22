import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  let user = null;
  let supabaseResponse: NextResponse;

  try {
    const result = await updateSession(request);
    user = result.user;
    supabaseResponse = result.supabaseResponse;
  } catch {
    // Missing Supabase env during early setup — pass through
    return NextResponse.next();
  }

  const isLoggedIn = !!user;
  const role =
    user?.app_metadata?.role === "ADMIN" ? "ADMIN" : "USER";

  const isAuthPage =
    pathname.startsWith("/login") || pathname.startsWith("/signup");
  const isForgotPage = pathname.startsWith("/forgot-password");
  const isResetPage = pathname.startsWith("/reset-password");
  const isProtected =
    pathname.startsWith("/bookings") ||
    pathname.startsWith("/showtimes") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/account");
  const isAdmin = pathname.startsWith("/admin");

  if ((isAuthPage || isForgotPage) && isLoggedIn) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // reset-password requires an active recovery/session from the email link
  if (isResetPage && !isLoggedIn) {
    const forgot = request.nextUrl.clone();
    forgot.pathname = "/forgot-password";
    return NextResponse.redirect(forgot);
  }

  if (isProtected && !isLoggedIn) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(login);
  }

  if (isAdmin && role !== "ADMIN") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/login",
    "/signup",
    "/forgot-password",
    "/reset-password",
    "/bookings/:path*",
    "/showtimes/:path*",
    "/admin/:path*",
    "/account/:path*",
    "/auth/callback",
  ],
};
