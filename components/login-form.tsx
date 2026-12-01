"use client";

import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AuthFormHooks, AuthView } from "@/components/auth/types";
import { passwordForAuthProvider } from "@/lib/auth/password-policy";
import { GOOGLE_AUTH_ENABLED, startOAuthRedirect } from "@/lib/auth/oauth";
import { AuthSubmittingOverlay } from "@/components/auth/auth-submitting-overlay";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="mr-2 h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285f4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34a853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#0558fb"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#ea4335"/>
    </svg>
  );
}

export function LoginForm({
  className,
  onSwitchView,
  onSuccess,
  nextPath,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & AuthFormHooks) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  const switchTo = (view: AuthView, href: string) => {
    if (onSwitchView) onSwitchView(view);
    else router.push(href);
  };

  const handleGoogleSignIn = async () => {
    const supabase = createClient();
    setError(null);
    setIsGoogleLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: startOAuthRedirect({ next: nextPath }),
          // Always let the user choose an account. Without this Google silently
          // reuses whichever account the browser is already signed into, which
          // looks like a hang when it isn't the one the user wanted.
          queryParams: { prompt: "select_account" },
        },
      });
      if (error) throw error;
      // supabase-js navigates to `data.url` itself. No URL means the provider
      // never got as far as issuing one — surface it instead of leaving the
      // button spinning on "Redirecting..." forever.
      if (!data?.url) {
        throw new Error("Google sign-in is unavailable right now. Try email instead.");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not start Google sign-in",
      );
      setIsGoogleLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      const { error, data: authData } = await supabase.auth.signInWithPassword({
        email,
        password: passwordForAuthProvider(password),
      });
      if (error) throw error;

      // Block login if email not yet confirmed — hand off to the OTP view so
      // the user can resend a code and finish verification on the spot.
      if (!authData.user?.email_confirmed_at) {
        await supabase.auth.signOut();
        if (onSuccess) {
          onSuccess({ view: "verify-otp", email });
          return;
        }
        setError("Please verify your email before logging in. Enter the code we sent to your inbox.");
        return;
      }

      const userId = authData.user.id;

      // Ensure a profile + wallet row exists. Handles the edge case where a
      // user confirmed their email through a path that didn't run ensureUserProfile
      // (e.g. a Supabase admin manually confirmed the account).
      await fetch("/api/auth/setup-profile", { method: "POST" });

      const { data: profile } = await supabase
        .from("profiles")
        .select("role, is_banned, ban_reason")
        .eq("id", userId)
        .single();

      // Block banned users
      if (profile?.is_banned) {
        await supabase.auth.signOut();
        setError(profile.ban_reason ? `Your account has been suspended: ${profile.ban_reason}` : "Your account has been suspended. Contact support.");
        return;
      }

      const redirectTo = (profile?.role === "admin" || profile?.role === "superadmin") ? "/admin" : "/protected";
      if (onSuccess) onSuccess({ redirectTo });
      else router.push(redirectTo);
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card aria-busy={isLoading} className="relative overflow-hidden rounded-[30px] border border-white/[0.1] bg-[#11101a]/95 text-bp-text shadow-[0_30px_100px_rgba(0,0,0,0.7),0_0_70px_rgba(139,92,246,0.14)] backdrop-blur-2xl">
        {isLoading && (
          <AuthSubmittingOverlay
            title="Signing you in"
            message="Checking your account and opening the lobby."
          />
        )}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-gradient-to-br from-violet-500/20 via-fuchsia-400/[0.05] to-transparent" />
        <div className="pointer-events-none absolute -top-16 left-1/2 h-32 w-56 -translate-x-1/2 rounded-full bg-violet-500/20 blur-3xl" />
        <CardHeader className="relative space-y-4 p-7 pb-4">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-violet-300/20 bg-violet-300/[0.08] px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 shadow-[0_0_12px_rgba(110,231,183,0.8)]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-violet-200">
                Secure sign in
              </span>
            </div>
            <div className="grid h-10 w-10 place-items-center rounded-2xl border border-violet-300/15 bg-violet-300/[0.08] text-violet-200">
              <LockKeyhole className="h-[18px] w-[18px]" />
            </div>
          </div>
          <CardTitle className="text-[32px] font-black leading-[1.02] tracking-tight">
            Welcome back
          </CardTitle>
          <CardDescription className="text-sm leading-6 text-white/45">
            Sign in to pick up where you left off.
          </CardDescription>
        </CardHeader>
        <CardContent className="relative p-7 pt-2">
          <form onSubmit={handleLogin}>
            <div className="flex flex-col gap-4">
              <div className="grid gap-2">
                <Label
                  htmlFor="email"
                  className="text-xs font-bold uppercase tracking-[0.18em] text-white/42"
                >
                  Email
                </Label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-200/45" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-12 rounded-2xl border-white/[0.1] bg-[#050b18]/75 pl-11 pr-4 text-bp-text shadow-none placeholder:text-white/30 focus-visible:ring-violet-400"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <div className="flex items-center">
                  <Label
                    htmlFor="password"
                    className="text-xs font-bold uppercase tracking-[0.18em] text-white/42"
                  >
                    Password
                  </Label>
                  <button
                    type="button"
                    onClick={() => switchTo("forgot", "/auth/forgot-password")}
                    className="ml-auto inline-block text-xs font-semibold text-violet-400/80 underline-offset-4 transition-colors hover:text-violet-400 hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <LockKeyhole className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-violet-200/45" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-12 rounded-2xl border-white/[0.1] bg-[#050b18]/75 pl-11 pr-11 text-bp-text shadow-none placeholder:text-white/30 focus-visible:ring-violet-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 transition-colors hover:text-white/70"
                    tabIndex={-1}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              {error && (
                <p className="rounded-2xl border border-bp-lose/20 bg-bp-lose/10 px-3 py-2 text-sm text-bp-lose">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                className="mt-1 h-12 w-full rounded-2xl bg-gradient-to-r from-violet-400 to-[#6d28d9] text-[14px] font-black uppercase tracking-[0.1em] text-[#ffffff] shadow-[0_12px_30px_rgba(139,92,246,0.28)] transition-all hover:brightness-110 active:scale-[0.99]"
                disabled={isLoading}
              >
                {isLoading ? "Entering..." : "Login"}
              </Button>
            </div>

            <div className="mt-5 text-center text-sm text-white/45">
              New to Nex11?{" "}
              <button
                type="button"
                onClick={() => switchTo("signup", "/auth/sign-up")}
                className="font-bold text-violet-400 underline-offset-4 hover:underline"
              >
                Create account
              </button>
            </div>
          </form>

          {GOOGLE_AUTH_ENABLED && (
          <>
          <div className="relative my-4">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-white/[0.08]" />
            </div>
            <div className="relative flex justify-center">
              <span className="bg-bp-mid rounded-full px-3 text-[11px] font-semibold uppercase tracking-widest text-white/30">
                or
              </span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="h-12 w-full rounded-2xl border-white/[0.1] bg-white/[0.04] font-semibold text-bp-text transition-all hover:bg-white/[0.08] hover:text-bp-text"
            onClick={handleGoogleSignIn}
            disabled={isGoogleLoading}
          >
            <GoogleIcon />
            {isGoogleLoading ? "Redirecting..." : "Continue with Google"}
          </Button>
          </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
