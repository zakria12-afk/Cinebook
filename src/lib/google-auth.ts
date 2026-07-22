/** Show Google button when enabled in env (configure provider in Supabase dashboard). */
export function isGoogleAuthEnabled() {
  return process.env.NEXT_PUBLIC_SUPABASE_GOOGLE_ENABLED === "true";
}
