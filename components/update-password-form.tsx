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
import { KeyRound, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AuthFormHooks } from "@/components/auth/types";
import {
  MIN_PASSWORD_LENGTH,
  passwordForAuthProvider,
  passwordLengthError,
} from "@/lib/auth/password-policy";

export function UpdatePasswordForm({
  className,
  onSuccess,
  ...props
}: React.ComponentPropsWithoutRef<"div"> & Pick<AuthFormHooks, "onSuccess">) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setIsLoading(false);
      return;
    }

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(passwordLengthError());
      setIsLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: passwordForAuthProvider(password),
      });
      if (error) throw error;
      if (onSuccess) onSuccess({});
      else router.push("/protected");
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <Card className="relative overflow-hidden rounded-[32px] border-white/[0.08] bg-[#17181f] text-bp-text shadow-[0_24px_80px_rgba(0,0,0,0.55)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-violet-500/15 to-transparent" />
        <div className="pointer-events-none absolute -top-16 left-1/2 h-32 w-56 -translate-x-1/2 rounded-full bg-violet-500/15 blur-3xl" />
        <CardHeader className="relative space-y-4 p-7 pb-4">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-bp-win shadow-[0_0_12px_rgba(94,234,212,0.9)]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.24em] text-violet-200">
                New Key
              </span>
            </div>
            <span className="grid h-10 w-10 place-items-center rounded-full border border-violet-300/30 bg-violet-400/10 text-violet-200">
              <KeyRound className="h-5 w-5" />
            </span>
          </div>
          <CardTitle className="text-[34px] font-black leading-[1.02] tracking-tight">
            New password
          </CardTitle>
          <CardDescription className="text-sm leading-6 text-white/45">
            Enter and confirm your new secure password.
          </CardDescription>
        </CardHeader>
        <CardContent className="relative p-7 pt-2">
          <form onSubmit={handleUpdatePassword}>
            <div className="flex flex-col gap-4">
              <div className="grid gap-2">
                <Label
                  htmlFor="password"
                  className="text-xs font-bold uppercase tracking-[0.18em] text-white/42"
                >
                  New password
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder={`Min. ${MIN_PASSWORD_LENGTH} characters`}
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 rounded-full border-white/[0.08] bg-white/[0.045] px-5 text-bp-text shadow-none placeholder:text-white/22 focus-visible:ring-bp-accent"
                />
              </div>
              <div className="grid gap-2">
                <Label
                  htmlFor="confirm-password"
                  className="text-xs font-bold uppercase tracking-[0.18em] text-white/42"
                >
                  Confirm new password
                </Label>
                <Input
                  id="confirm-password"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-12 rounded-full border-white/[0.08] bg-white/[0.045] px-5 text-bp-text shadow-none focus-visible:ring-bp-accent"
                />
              </div>
              {error && (
                <p className="rounded-2xl border border-bp-lose/20 bg-bp-lose/10 px-3 py-2 text-sm text-bp-lose">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                className="mt-1 h-12 w-full rounded-full bg-gradient-to-r from-violet-500 to-purple-600 text-[15px] font-black uppercase tracking-[0.08em] text-white shadow-[0_0_28px_rgba(139,92,246,0.36)] transition-all hover:scale-[1.01] hover:from-violet-400 hover:to-purple-500 active:scale-[0.99]"
                disabled={isLoading}
              >
                {isLoading ? "Saving..." : "Save Password"}
              </Button>
            </div>
            <div className="mt-4 flex items-center justify-center gap-2 rounded-2xl border border-bp-win/15 bg-bp-win/5 px-3 py-2 text-[11px] font-semibold text-bp-win/80">
              <ShieldCheck className="h-3.5 w-3.5" />
              Encrypted account recovery
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
