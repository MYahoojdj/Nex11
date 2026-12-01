"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import { Nex11Button } from "@/components/ui/nex11-button";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export function BottomSheet({ open, onClose, title, children }: BottomSheetProps) {
  const panelRef = useRef<HTMLDivElement>(null), closeRef = useRef(onClose); closeRef.current = onClose;
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => panelRef.current?.focus());
    const onKey = (event: KeyboardEvent) => {
      const panel = panelRef.current;
      if (!panel || [...document.querySelectorAll('[aria-modal="true"]:not([aria-hidden="true"]):not([inert])')].at(-1) !== panel) return;
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeRef.current(); }
      if (event.key === "Tab") {
        const items = [...panel.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),a[href],[tabindex="0"]')].filter((item) => item.getClientRects().length > 0);
        const first = items[0], last = items.at(-1);
        if (!first) { event.preventDefault(); panel.focus(); }
        else if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && (document.activeElement === last || !panel.contains(document.activeElement))) { event.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => { cancelAnimationFrame(frame); window.removeEventListener("keydown", onKey, true); if (previous?.isConnected) previous.focus({ preventScroll: true }); };
  }, [open]);

  return (
    <>
      <div
        aria-hidden="true"
        inert={!open}
        className={cn(
          "fixed inset-0 z-40 bg-[#05030b]/82 backdrop-blur-xl transition-opacity duration-300",
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal={open ? "true" : undefined}
        aria-label={title}
        aria-hidden={!open}
        inert={!open}
        tabIndex={-1}
        className={cn(
          "fixed inset-x-3 bottom-3 z-50 mx-auto w-auto max-w-[580px] overflow-hidden",
          "rounded-[28px] border border-violet-300/[0.14] bg-[linear-gradient(155deg,rgba(22,16,40,0.98),rgba(8,7,15,0.99)_62%)] backdrop-blur-2xl",
          "shadow-[0_30px_100px_rgba(0,0,0,0.82),0_0_50px_rgba(124,58,237,0.15),inset_0_1px_0_rgba(255,255,255,0.07)]",
          "transition-all duration-300 ease-out",
          open ? "translate-y-0 opacity-100" : "translate-y-[110%] opacity-0 pointer-events-none"
        )}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-fuchsia-300/65 to-transparent" />
        <div className="pointer-events-none absolute -top-24 right-0 h-48 w-56 rounded-full bg-fuchsia-500/10 blur-3xl" />
        {/* Header */}
        <div className="relative flex items-center justify-between gap-3 border-b border-white/[0.055] px-5 pb-4 pt-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-[13px] border border-violet-300/20 bg-violet-400/10 font-bp-mono text-[10px] font-black text-violet-200 shadow-[0_8px_24px_rgba(76,29,149,0.25)]">N11</span>
            <div>
              <p className="font-bp-mono text-[8px] font-black uppercase tracking-[0.22em] text-violet-300/55">Secure cashier</p>
              <h2 className="font-bp-ui text-[19px] font-black tracking-tight text-white">{title}</h2>
            </div>
          </div>
          <Nex11Button
            onClick={onClose}
            aria-label="Close"
            variant="secondary"
            size="icon"
            className="text-white/55"
          >
            <X size={18} />
          </Nex11Button>
        </div>
        <div className="relative overflow-y-auto" style={{ maxHeight: "78vh" }}>
          {children}
        </div>
      </div>
    </>
  );
}
