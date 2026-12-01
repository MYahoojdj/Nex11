export function hasSupabaseSessionCookie(cookies: readonly { name: string }[]) {
  // Supabase SSR stores the session in this cookie or in numbered chunks.
  return cookies.some(({ name }) => /^sb-.+-auth-token(?:\.\d+)?$/.test(name));
}
