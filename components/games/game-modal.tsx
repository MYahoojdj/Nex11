"use client";

import { Info, X } from "lucide-react";
import React, { useEffect, useRef } from "react";
import { Nex11Button } from "@/components/ui/nex11-button";

interface GameModalProps {
  open: boolean;
  onClose: () => void;
  /** reminder = branded prompt · exit = paused-session card · info = compact table shell */
  variant: "reminder" | "exit" | "info";
  title?: string;
  children: React.ReactNode;
}

/**
 * Renders as `absolute inset-0` so it must be placed inside a positioned
 * ancestor (the scaled <main> on mobile, or a relative <main> on desktop).
 * Both layouts in GamesWrapper satisfy this requirement.
 */
export function GameModal({ open, onClose, variant, title, children }: GameModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose); closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const onKey = (event: KeyboardEvent) => {
      const dialog = dialogRef.current;
      if (!dialog || [...document.querySelectorAll('[aria-modal="true"]:not([aria-hidden="true"]):not([inert])')].at(-1) !== dialog) return;
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeRef.current(); }
      if (event.key === "Tab") {
        const focusable = [...dialog.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],summary,[tabindex="0"]')].filter((item) => item.getClientRects().length > 0);
        const first = focusable[0], last = focusable.at(-1);
        if (!first) { event.preventDefault(); dialog.focus(); }
        else if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || !dialog.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey, true);
    const frame = requestAnimationFrame(() => dialogRef.current?.focus());
    return () => { cancelAnimationFrame(frame); window.removeEventListener("keydown", onKey, true); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="absolute inset-0 z-[100] flex items-center justify-center p-3"
      style={{ background: "rgba(5,3,11,0.86)", backdropFilter: "blur(16px)" }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      {variant === "reminder" ? (
        /* ── Glass reminder card with glowing ring ── */
        <div ref={dialogRef} tabIndex={-1} role="alertdialog" aria-modal="true" aria-label={title ?? "Game message"} className="relative w-full max-w-[520px] rounded-[28px] border border-violet-300/[0.15] bg-[linear-gradient(155deg,rgba(22,16,40,0.98),rgba(8,7,15,0.99)_64%)] p-6 shadow-[0_32px_100px_rgba(0,0,0,0.8),0_0_48px_rgba(124,58,237,0.16),inset_0_1px_0_rgba(255,255,255,0.07)] outline-none backdrop-blur-2xl">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-fuchsia-300/70 to-transparent" />
          <div className="mx-auto -mt-12 mb-4 grid h-14 w-14 place-items-center rounded-[18px] border border-violet-300/30 bg-gradient-to-br from-violet-600 to-fuchsia-500 text-white shadow-[0_12px_32px_rgba(139,92,246,0.38)]">
            <Info className="h-6 w-6" />
          </div>
          {title && (
            <h3 className="mb-3 text-center text-[20px] font-black tracking-tight text-white">
              {title}
            </h3>
          )}
          {children}
        </div>
      ) : variant === "exit" ? (
        <div ref={dialogRef} tabIndex={-1} role="alertdialog" aria-modal="true" aria-label={title ?? "Leave game"} className="relative w-full max-w-[560px] overflow-hidden rounded-[32px] border border-white/[0.1] bg-[#0c0a12] shadow-[0_40px_120px_rgba(0,0,0,.88),0_0_70px_rgba(124,58,237,.16)] outline-none">
          <div aria-hidden className="absolute -right-24 -top-28 h-72 w-72 rounded-full bg-violet-600/25 blur-[70px]" />
          <div aria-hidden className="absolute -bottom-24 -left-20 h-52 w-52 rounded-full bg-amber-400/10 blur-[60px]" />
          <div aria-hidden className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-violet-400 via-fuchsia-500 to-[#f6d27a]" />
          <div aria-hidden className="absolute right-8 top-0 h-px w-40 bg-gradient-to-r from-transparent via-[#f6d27a]/80 to-transparent" />

          <div className="relative flex items-start justify-between gap-4 px-6 pb-4 pt-6 sm:px-7 sm:pt-7">
            <div>
              <div className="mb-2 flex items-center gap-2 font-bp-mono text-[9px] font-bold uppercase tracking-[2.6px] text-violet-300/75">
                <span className="h-1.5 w-1.5 rounded-full bg-violet-400 shadow-[0_0_9px_#8b5cf6]" />
                Session checkpoint
              </div>
              {title && <h3 className="text-[26px] font-extrabold tracking-[-.035em] text-white sm:text-[30px]">{title}</h3>}
              <p className="mt-1 text-[12px] text-white/38">Your round history and balance are already saved.</p>
            </div>
            <button onClick={onClose} type="button" aria-label="Close leave-game warning" className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/[0.09] bg-white/[0.04] text-white/45 transition hover:border-white/20 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="relative px-6 pb-6 sm:px-7 sm:pb-7">{children}</div>
        </div>
      ) : (
        /* ── Floating panel: title left, close pill right ── */
        <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title ?? "Game information"} className="relative flex max-h-full w-full max-w-[660px] flex-col overflow-hidden rounded-[28px] border border-violet-300/[0.14] bg-[linear-gradient(155deg,rgba(22,16,40,0.98),rgba(8,7,15,0.99)_64%)] shadow-[0_32px_100px_rgba(0,0,0,0.82),0_0_48px_rgba(124,58,237,0.15),inset_0_1px_0_rgba(255,255,255,0.07)] outline-none backdrop-blur-2xl">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-fuchsia-300/65 to-transparent" />
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.055] px-5 py-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[13px] border border-violet-300/20 bg-violet-400/10 font-bp-mono text-[9px] font-black text-violet-200">N11</span>
              {title && (
                <h3 className="truncate text-[18px] font-black tracking-tight text-white">{title}</h3>
              )}
            </div>
            <Nex11Button
              onClick={onClose}
              aria-label="Close"
              variant="secondary"
              size="icon"
              className="shrink-0 text-white/55"
            >
              <X className="h-[18px] w-[18px]" />
            </Nex11Button>
          </div>

          <div className="overflow-y-auto" style={{ maxHeight: "80vh" }}>
            {children}
          </div>

          <div className="p-4 pt-3">
            <Nex11Button onClick={onClose} className="w-full">
              Close
            </Nex11Button>
          </div>
        </div>
      )}
    </div>
  );
}
