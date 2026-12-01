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
import { MailCheck, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AuthFormHooks, AuthView } from "@/components/auth/types";

export function ForgotPasswordForm({
  className,
  onSwitchView,
  onSuccess,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & AuthFormHooks) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const switchTo = (view: AuthView, href: string) => {
    if (onSwitchView) onSwitchView(view);
    else router.push(href);
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    try {
      // OTP-only recovery: the "Reset password" email delivers a numeric code
      // ({{ .Token }}) verified in the next view, so there is no link and no
      // `redirectTo` to allow-list.
      const { error } = await supabase.auth.resetPasswordForEmail(email);
      if (error) throw error;
      if (onSuccess) onSuccess({ view: "verify-recovery", email });
      else setSuccess(true);
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      {success ? (
        <Card className="relative overflow-hidden rounded-[32px] border-white/[0.08] bg-[#17181f] text-bp-text shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-violet-500/15 to-transparent" />
          <div className="pointer-events-none absolute -top-16 left-1/2 h-32 w-56 -translate-x-1/2 rounded-full bg-violet-500/15 blur-3xl" />
          <CardHeader className="relative space-y-4 p-7 pb-4">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-bp-win/20 bg-bp-win/10 px-3 py-1">
                <span className="h-1.5 w-1.5 rounded-full bg-bp-win shadow-[0_0_12px_rgba(94,234,212,0.9)]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-bp-win">
                  Code Sent
                </span>
              </div>
              <span className="grid h-10 w-10 place-items-center rounded-full border border-violet-300/30 bg-violet-400/10 text-violet-200">
                <MailCheck className="h-5 w-5" />
              </span>
            </div>
            <CardTitle className="text-[34px] font-black leading-[1.02] tracking-tight">
              Check your email
            </CardTitle>
            <CardDescription className="text-sm leading-6 text-white/45">
              Your reset code is on the way.
            </CardDescription>
          </CardHeader>
          <CardContent className="relative p-7 pt-2">
            <p className="rounded-2xl border border-white/[0.06] bg-white/[0.035] p-4 text-sm leading-6 text-white/50">
              If you registered using your email and password, you will receive
              a reset code by email. Enter it on the next step to choose a new
              password.
            </p>
            <div className="mt-5 text-center text-sm text-white/45">
              Got the code?{" "}
              <button
                type="button"
                onClick={() =>
                  switchTo("verify-recovery", "/?auth=verify-recovery")
                }
                className="font-bold text-violet-300 underline-offset-4 hover:underline"
              >
                Enter it now
              </button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="relative overflow-hidden rounded-[32px] border-white/[0.08] bg-[#17181f] text-bp-text shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-violet-500/15 to-transparent" />
          <div className="pointer-events-none absolute -top-16 left-1/2 h-32 w-56 -translate-x-1/2 rounded-full bg-violet-500/15 blur-3xl" />
          <CardHeader className="relative space-y-4 p-7 pb-4">
            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1">
                <span className="h-1.5 w-1.5 rounded-full bg-bp-win shadow-[0_0_12px_rgba(94,234,212,0.9)]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-violet-200">
                  Recovery
                </span>
              </div>
              <span className="grid h-10 w-10 place-items-center rounded-full border border-violet-300/30 bg-violet-400/10 text-violet-200">
                <RotateCcw className="h-5 w-5" />
              </span>
            </div>
            <CardTitle className="text-[34px] font-black leading-[1.02] tracking-tight">
              Reset password
            </CardTitle>
            <CardDescription className="text-sm leading-6 text-white/45">
              Enter your email and we will send a reset code.
            </CardDescription>
          </CardHeader>
          <CardContent className="relative p-7 pt-2">
            <form onSubmit={handleForgotPassword}>
              <div className="flex flex-col gap-6">
                <div className="grid gap-2">
                  <Label
                    htmlFor="email"
                    className="text-xs font-bold uppercase tracking-[0.18em] text-white/42"
                  >
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="m@example.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-12 rounded-full border-white/[0.08] bg-white/[0.045] px-5 text-bp-text shadow-none placeholder:text-white/22 focus-visible:ring-bp-accent"
                  />
                </div>
                {error && (
                  <p className="rounded-2xl border border-bp-lose/20 bg-bp-lose/10 px-3 py-2 text-sm text-bp-lose">
                    {error}
                  </p>
                )}
                <Button
                  type="submit"
                  className="h-12 w-full rounded-full bg-gradient-to-r from-violet-500 to-purple-600 text-[15px] font-black uppercase tracking-[0.08em] text-white shadow-[0_0_28px_rgba(139,92,246,0.36)] transition-all hover:scale-[1.01] hover:from-violet-400 hover:to-purple-500 active:scale-[0.99]"
                  disabled={isLoading}
                >
                  {isLoading ? "Sending..." : "Send Reset Code"}
                </Button>
              </div>
              <div className="mt-5 text-center text-sm text-white/45">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => switchTo("login", "/auth/login")}
                  className="font-bold text-violet-300 underline-offset-4 hover:underline"
                >
                  Login
                </button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
