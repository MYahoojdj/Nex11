"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Headphones, Mail, Phone, X } from "lucide-react";
import { supportChannelLink, type SupportChannel, type SupportContacts } from "@/lib/support-contacts";

function WhatsAppGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.93 9.93 0 1 0 12.04 2Zm0 18.13a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.07.89.9-3-.2-.31a8.22 8.22 0 1 1 6.86 3.75Zm4.5-6.15c-.25-.12-1.46-.72-1.69-.8-.23-.09-.39-.13-.56.12-.16.25-.64.8-.79.97-.14.16-.29.18-.54.06a6.73 6.73 0 0 1-3.36-2.94c-.25-.44.25-.41.72-1.36.08-.16.04-.3-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.41-.56-.42h-.48a.92.92 0 0 0-.66.31 2.79 2.79 0 0 0-.87 2.07 4.84 4.84 0 0 0 1.01 2.57 11.08 11.08 0 0 0 4.24 3.75c1.58.68 2.2.74 2.99.62.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.08.14-1.18-.06-.11-.22-.17-.47-.3Z" />
    </svg>
  );
}

function TelegramGlyph({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M21.94 4.3 18.9 18.65c-.23 1.01-.83 1.26-1.68.79l-4.63-3.41-2.23 2.15c-.25.25-.45.45-.93.45l.33-4.71 8.58-7.75c.37-.33-.08-.52-.58-.18L7.15 12.67l-4.57-1.43c-.99-.31-1.01-.99.21-1.47l17.86-6.88c.83-.31 1.55.19 1.29 1.41Z" />
    </svg>
  );
}

/** Display order and brand look of each channel. Blank channels are skipped. */
const CHANNELS: { key: SupportChannel; title: string; hint: string; icon: React.ReactNode; tint: string }[] = [
  { key: "whatsapp", title: "WhatsApp", hint: "Fastest reply", icon: <WhatsAppGlyph className="h-[18px] w-[18px]" />, tint: "bg-[#25d366] text-white" },
  { key: "telegram", title: "Telegram", hint: "Chat with us", icon: <TelegramGlyph className="h-[17px] w-[17px]" />, tint: "bg-[#2aabee] text-white" },
  { key: "phone", title: "Call us", hint: "Talk to support", icon: <Phone className="h-4 w-4" />, tint: "bg-white/10 text-white" },
  { key: "email", title: "Email", hint: "We reply within 24h", icon: <Mail className="h-4 w-4" />, tint: "bg-white/10 text-white" },
];

// Orbit positions (degrees, screen coords: 180 = left, 270 = up) by channel
// count, kept on the left/top side because the button hugs the right edge.
const ORBIT_ANGLES = [[225], [195, 255], [180, 225, 270], [170, 205, 240, 275]];
const ORBIT_RADIUS = 40;

/**
 * Floating "Contact us" button for the lobby. Shows only the channels an admin
 * filled in under Settings and hides itself while a game is open.
 */
export function ContactWidget({ contacts }: { contacts: SupportContacts }) {
  const [open, setOpen] = useState(false);
  const [inGame, setInGame] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const channels = CHANNELS.filter((channel) => contacts[channel.key]);

  useEffect(() => {
    const onGameView = (event: Event) => {
      const active = Boolean((event as CustomEvent<boolean>).detail);
      setInGame(active);
      if (active) setOpen(false);
    };
    window.addEventListener("nex11:game-view", onGameView);
    return () => window.removeEventListener("nex11:game-view", onGameView);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("pointerdown", onPointer); window.removeEventListener("keydown", onKey); };
  }, [open]);

  if (channels.length === 0 || inGame) return null;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            aria-hidden
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          />
        )}
      </AnimatePresence>

      {/* Pinned to the right edge of the 600px lobby column, above the bottom nav. */}
      <div
        ref={rootRef}
        className="fixed z-40 flex flex-col items-end gap-3"
        style={{
          right: "max(16px, calc(50vw - 300px + 16px))",
          bottom: "calc(max(12px, env(safe-area-inset-bottom)) + 84px)",
        }}
      >
        <AnimatePresence>
          {open && (
            <motion.div
              role="dialog"
              aria-label="Contact support"
              className="w-[min(280px,calc(100vw-32px))] origin-bottom-right overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#141419]/95 shadow-[0_24px_60px_rgba(0,0,0,0.6)] backdrop-blur-2xl"
              initial={{ opacity: 0, scale: 0.85, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              transition={{ type: "spring", damping: 24, stiffness: 340 }}
            >
              <div className="relative px-4 pb-3 pt-4">
                <div aria-hidden className="absolute inset-x-0 top-0 h-20 bg-[radial-gradient(ellipse_at_100%_0%,rgba(124,58,237,0.3),transparent_70%)]" />
                <p className="relative flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" /> Support online
                </p>
                <p className="relative mt-1 text-[16px] font-bold tracking-tight text-white">How can we help?</p>
              </div>
              <ul className="px-2 pb-2">
                {channels.map((channel, index) => {
                  const link = supportChannelLink(channel.key, contacts[channel.key]);
                  const external = channel.key === "whatsapp" || channel.key === "telegram";
                  return (
                    <motion.li
                      key={channel.key}
                      initial={{ opacity: 0, x: 12 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.05 + index * 0.05, duration: 0.22 }}
                    >
                      <a
                        href={link.href}
                        target={external ? "_blank" : undefined}
                        rel={external ? "noopener noreferrer" : undefined}
                        onClick={() => setOpen(false)}
                        className="group flex items-center gap-3 rounded-2xl px-2.5 py-2.5 transition-colors hover:bg-white/[0.05]"
                      >
                        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${channel.tint}`}>{channel.icon}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13px] font-semibold text-white">{channel.title}</span>
                          <span className="block truncate text-[11px] text-white/45">{link.display}</span>
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-white/25 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white/60" />
                      </a>
                    </motion.li>
                  );
                })}
              </ul>
              <Link
                href="/protected/support#faq"
                onClick={() => setOpen(false)}
                className="block border-t border-white/[0.06] px-4 py-3 text-center text-[11px] font-medium text-white/45 transition-colors hover:text-white"
              >
                Browse FAQ & help centre
              </Link>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-label={open ? "Close support" : "Contact support"}
          aria-expanded={open}
          className="relative grid h-[52px] w-[52px] place-items-center rounded-full bg-gradient-to-b from-[#8b5cf6] to-[#6d28d9] text-white shadow-[0_12px_30px_rgba(124,58,237,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] ring-1 ring-white/10"
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: "spring", damping: 18, stiffness: 300, delay: 0.6 }}
        >
          {!open && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-violet-500/30 [animation-duration:2.6s]" />}
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={open ? "close" : "open"}
              initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
              animate={{ rotate: 0, opacity: 1, scale: 1 }}
              exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.18 }}
              className="relative"
            >
              {open ? <X className="h-5 w-5" /> : <Headphones className="h-5 w-5" />}
            </motion.span>
          </AnimatePresence>
        </motion.button>

        {/* Closed state: the available channels orbit the button so players can
            tell at a glance it's WhatsApp/Telegram support. Decorative only. */}
        <AnimatePresence>
          {!open && channels.map((channel, index) => {
            const angle = ORBIT_ANGLES[Math.min(channels.length, 4) - 1][index] * Math.PI / 180;
            const isWhatsApp = channel.key === "whatsapp";
            const size = isWhatsApp ? 28 : 22;
            return (
              <motion.span
                key={`orbit-${channel.key}`}
                aria-hidden
                className={`pointer-events-none absolute grid place-items-center rounded-full border-2 border-[#0c0d11] shadow-[0_4px_12px_rgba(0,0,0,0.5)] ${channel.tint}`}
                style={{ width: size, height: size, right: 26 - size / 2, bottom: 26 - size / 2 }}
                initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                animate={{
                  x: Math.cos(angle) * ORBIT_RADIUS,
                  y: [Math.sin(angle) * ORBIT_RADIUS, Math.sin(angle) * ORBIT_RADIUS - 3, Math.sin(angle) * ORBIT_RADIUS],
                  scale: 1,
                  opacity: 1,
                }}
                exit={{ x: 0, y: 0, scale: 0, opacity: 0, transition: { duration: 0.18 } }}
                transition={{
                  x: { type: "spring", damping: 14, stiffness: 220, delay: 0.8 + index * 0.08 },
                  scale: { type: "spring", damping: 14, stiffness: 220, delay: 0.8 + index * 0.08 },
                  opacity: { delay: 0.8 + index * 0.08 },
                  y: { duration: 2.4, delay: 1.2 + index * 0.3, repeat: Infinity, ease: "easeInOut" },
                }}
              >
                <span className={isWhatsApp ? "[&>svg]:h-4 [&>svg]:w-4" : "[&>svg]:h-3 [&>svg]:w-3"}>{channel.icon}</span>
              </motion.span>
            );
          })}
        </AnimatePresence>
      </div>
    </>
  );
}
