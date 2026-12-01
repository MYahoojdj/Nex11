"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";
import { Nex11Button } from "@/components/ui/nex11-button";

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Identifies the current view; changing it while open re-focuses the first field. */
  contentKey?: string;
}

/**
 * Responsive auth modal shell — hand-rolled to match the existing `BottomSheet`
 * (no extra dependency). Centered dialog on desktop (`sm:` and up), slide-up
 * bottom sheet on mobile. Handles Escape, backdrop click, body scroll-lock,
 * focus-in / focus-restore, and enter/exit transitions.
 *
 * The form's own <Card> provides the visual chrome; this only positions it,
 * dims the background, and floats a close button above the card.
 */
export function AuthDialog({ open, onClose, children, contentKey }: AuthDialogProps) {
  const [render, setRender] = useState(open);
  const [show, setShow] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const lastFocused = useRef<HTMLElement | null>(null);
  const wasOpen = useRef(false);

  const requestClose = useCallback(() => {
    const isSubmitting = panelRef.current?.querySelector("[data-auth-loading]");
    if (!isSubmitting) onClose();
  }, [onClose]);

  // Keep the latest content while open so the exit animation can still show it
  // for a frame after the parent clears the active view.
  const cached = useRef<React.ReactNode>(children);
  if (open) cached.current = children;

  // Mount/unmount with a transition window so both enter and exit animate.
  useEffect(() => {
    if (open) {
      setRender(true);
      const id = requestAnimationFrame(() => setShow(true));
      return () => cancelAnimationFrame(id);
    }
    setShow(false);
    const t = setTimeout(() => setRender(false), 300);
    return () => clearTimeout(t);
  }, [open]);

  // Escape to close + body scroll-lock while open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, requestClose]);

  // Focus the first field whenever the modal opens or switches view; restore
  // focus to the original trigger only when it closes.
  useEffect(() => {
    if (open) {
      if (!wasOpen.current) {
        lastFocused.current = document.activeElement as HTMLElement | null;
        wasOpen.current = true;
      }
      const id = requestAnimationFrame(() => {
        const panel = panelRef.current;
        const field =
          panel?.querySelector<HTMLElement>("input, textarea, select") ??
          panel?.querySelector<HTMLElement>("button");
        field?.focus();
      });
      return () => cancelAnimationFrame(id);
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      lastFocused.current?.focus?.();
    }
  }, [open, contentKey]);

  if (!render) return null;

  return (
    <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true">
      <div
        className={cn(
          "fixed inset-0 bg-black/85 backdrop-blur-xl transition-opacity duration-300",
          show ? "opacity-100" : "opacity-0",
        )}
        onClick={requestClose}
      >
        <div className="pointer-events-none absolute left-1/2 top-1/3 h-96 w-[min(90vw,52rem)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500/15 blur-[120px]" />
      </div>

      {/* Scroll container so tall forms (sign-up) never clip on short screens:
          centers when it fits, scrolls when it doesn't. */}
      <div className="fixed inset-0 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4 pt-20 sm:p-6">
          <div
            ref={panelRef}
            className={cn(
              "relative w-full max-w-[500px] transition-all duration-300 ease-out [&:has([data-auth-loading])_.auth-dialog-close]:hidden",
              show
                ? "translate-y-0 scale-100 opacity-100"
                : "translate-y-8 scale-95 opacity-0",
            )}
          >
            <Nex11Button
              type="button"
              onClick={requestClose}
              aria-label="Close"
              variant="secondary"
              size="sm"
              className="auth-dialog-close absolute -top-14 right-0 pr-2"
            >
              Close
              <span className="grid h-6 w-6 place-items-center rounded-lg bg-violet-500/25 text-violet-100">
                <X className="h-3.5 w-3.5" />
              </span>
            </Nex11Button>

            {cached.current}
          </div>
        </div>
      </div>
    </div>
  );
}
