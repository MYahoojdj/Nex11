"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { ArrowDownToLine, Check, Maximize2, Rocket, X } from "lucide-react";
import { Nex11Button } from "@/components/ui/nex11-button";

const DISMISS_KEY = "pwa_install_dismissed_at";
const DISMISS_DURATION = 60 * 60 * 1000; // 1 hour
const INSTALL_SETTLE_MS = 1800;
const HIDDEN_PATHS = ["/auth"];

type DeferredPrompt = Event & {
  prompt: () => Promise<void> | void;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type InstallState = "idle" | "prompting" | "accepted" | "installed" | "unavailable";

declare global {
  interface Window {
    __pwaPrompt?: DeferredPrompt;
  }
}

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function wasDismissedRecently() {
  try {
    const ts = localStorage.getItem(DISMISS_KEY);
    return ts ? Date.now() - Number(ts) < DISMISS_DURATION : false;
  } catch {
    return false;
  }
}

function saveDismiss() {
  try {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  } catch {}
}

function isHiddenPath(pathname: string) {
  return HIDDEN_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

export function PWAInstallPrompt() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [installState, setInstallState] = useState<InstallState>("idle");
  const [progress, setProgress] = useState(0);
  const promptRef = useRef<DeferredPrompt | null>(null);

  // Hide whenever the user navigates to an auth route.
  useEffect(() => {
    if (isHiddenPath(pathname)) setVisible(false);
  }, [pathname]);

  useEffect(() => {
    if (isStandalone() || wasDismissedRecently()) return;

    const show = (prompt: DeferredPrompt) => {
      if (isHiddenPath(window.location.pathname) || new URLSearchParams(window.location.search).has("game")) return;
      promptRef.current = prompt;
      setInstallState("idle");
      setProgress(0);
      setVisible(true);
    };

    if (window.__pwaPrompt) {
      show(window.__pwaPrompt);
    }

    const promptHandler = (event: Event) => {
      if (wasDismissedRecently()) return;
      event.preventDefault();
      const prompt = event as DeferredPrompt;
      window.__pwaPrompt = prompt;
      show(prompt);
    };

    const installedHandler = () => {
      promptRef.current = null;
      window.__pwaPrompt = undefined;
      setInstallState("installed");
      setProgress(100);
      window.setTimeout(() => setVisible(false), INSTALL_SETTLE_MS);
    };
    const gameViewHandler = (event: Event) => {
      if ((event as CustomEvent<boolean>).detail) setVisible(false);
      else if (window.__pwaPrompt && !wasDismissedRecently()) show(window.__pwaPrompt);
    };

    window.addEventListener("beforeinstallprompt", promptHandler);
    window.addEventListener("appinstalled", installedHandler);
    window.addEventListener("nex11:game-view", gameViewHandler);

    return () => {
      window.removeEventListener("beforeinstallprompt", promptHandler);
      window.removeEventListener("appinstalled", installedHandler);
      window.removeEventListener("nex11:game-view", gameViewHandler);
    };
  }, []);

  useEffect(() => {
    if (installState !== "prompting" && installState !== "accepted") return;

    const target = installState === "prompting" ? 72 : 94;
    const timer = window.setInterval(() => {
      setProgress((current) =>
        Math.min(target, current + (installState === "prompting" ? 8 : 3)),
      );
    }, 240);

    return () => window.clearInterval(timer);
  }, [installState]);

  const resetPrompt = () => {
    promptRef.current = null;
    window.__pwaPrompt = undefined;
  };

  const dismiss = () => {
    if (installState === "prompting" || installState === "accepted") return;
    saveDismiss();
    resetPrompt();
    setVisible(false);
  };

  const install = async () => {
    const prompt = promptRef.current ?? window.__pwaPrompt;

    if (!prompt || typeof prompt.prompt !== "function") {
      setInstallState("unavailable");
      return;
    }

    setInstallState("prompting");
    setProgress(18);

    try {
      // Chrome requires this to run directly from the button click.
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;

      resetPrompt();

      if (outcome === "accepted") {
        setInstallState("accepted");
        setProgress(86);
        window.setTimeout(() => {
          setProgress(100);
          setInstallState("installed");
          window.setTimeout(() => setVisible(false), INSTALL_SETTLE_MS);
        }, INSTALL_SETTLE_MS);
        return;
      }

      saveDismiss();
      setInstallState("idle");
      setProgress(0);
      setVisible(false);
    } catch {
      resetPrompt();
      setInstallState("unavailable");
      setProgress(0);
    }
  };

  if (!visible) return null;

  const isBusy = installState === "prompting" || installState === "accepted";
  const statusText =
    installState === "prompting"
      ? "Opening Chrome install prompt..."
      : installState === "accepted"
        ? "Installing Nex11..."
        : installState === "installed"
          ? "Installed"
          : installState === "unavailable"
            ? "Chrome is not offering install right now. Use the address bar install icon or reload this page."
            : "Play faster in fullscreen - no browser bar, instant launch from your home screen.";

  return (
    <div className="fixed inset-0 z-[200] flex items-end justify-center p-3 sm:items-center sm:p-5">
      <div className="absolute inset-0 bg-[#05030b]/82 backdrop-blur-xl" onClick={dismiss} />
      <div className="pointer-events-none absolute left-1/2 top-[42%] h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-700/20 blur-[110px]" />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-nex11-title"
        className="relative w-full max-w-[390px] overflow-hidden rounded-[28px] border border-violet-300/[0.16] bg-[linear-gradient(155deg,rgba(23,16,43,0.98),rgba(8,7,15,0.99)_64%)] shadow-[0_32px_100px_rgba(0,0,0,0.82),0_0_50px_rgba(124,58,237,0.16),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl"
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-fuchsia-300/70 to-transparent" />
        <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-fuchsia-500/15 blur-3xl" />

        <Nex11Button onClick={dismiss} disabled={isBusy} variant="secondary" size="icon" className="absolute right-4 top-4 z-10 text-white/55" aria-label="Close install prompt">
          <X className="h-4 w-4" />
        </Nex11Button>

        <div className="relative px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
          <div className="mb-7 flex items-center gap-3 pr-12">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[20px] border border-violet-300/25 bg-violet-400/10 shadow-[0_14px_34px_rgba(76,29,149,0.4),inset_0_1px_0_rgba(255,255,255,0.14)]">
              <Image src="/brand/fav-icons/android-chrome-192x192.png" alt="Nex11" width={50} height={50} className="h-[50px] w-[50px] object-contain" />
            </div>
            <div>
              <p className="font-bp-mono text-[9px] font-black uppercase tracking-[0.24em] text-violet-300/75">Nex11 app</p>
              <p className="mt-1 text-xs font-semibold text-white/45">The fastest way to play</p>
            </div>
          </div>

          <h2 id="install-nex11-title" className="text-[27px] font-black leading-[1.05] tracking-[-0.035em] text-white">Nex11, one tap away.</h2>
          <p className="mt-2 max-w-[330px] text-[13px] leading-5 text-white/48">{statusText}</p>

          {installState === "idle" && (
            <div className="mt-5 grid grid-cols-2 gap-2">
              <div className="flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.035] px-3 py-3 text-[11px] font-bold text-white/62"><Maximize2 className="h-4 w-4 text-violet-300" /> Fullscreen</div>
              <div className="flex items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.035] px-3 py-3 text-[11px] font-bold text-white/62"><Rocket className="h-4 w-4 text-fuchsia-300" /> Faster launch</div>
            </div>
          )}

          {installState !== "idle" && installState !== "unavailable" && (
            <div className="mt-5 overflow-hidden rounded-full border border-white/[0.07] bg-white/[0.04] p-0.5">
              <div className="h-1.5 rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-cyan-300 shadow-[0_0_14px_rgba(217,70,239,0.55)] transition-[width] duration-300" style={{ width: `${progress}%` }} />
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2.5">
            <Nex11Button onClick={install} disabled={isBusy || installState === "installed"} size="lg" className="w-full">
              {installState === "installed" ? <Check className="h-4 w-4" /> : <ArrowDownToLine className="h-4 w-4" />}
              {isBusy ? "Installing..." : installState === "installed" ? "Installed" : "Install Nex11"}
            </Nex11Button>
            <Nex11Button onClick={dismiss} disabled={isBusy} variant="secondary" className="w-full">Maybe later</Nex11Button>
          </div>
        </div>
      </div>
    </div>
  );
}
