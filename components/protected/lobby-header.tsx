"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ChevronRight, Gift, Headphones, Home, LayoutGrid, Menu, Search, Trophy, User, Users, Volume2, VolumeX, Wallet, X,
  type LucideIcon,
} from "lucide-react";
import { useFinanceDrawer } from "@/components/protected/finance-drawer-provider";
import { useAuthModal } from "@/components/auth/auth-modal-provider";
import type { GameSlug, RegistryGame } from "@/lib/games-catalogue";
import { useSharedAudio } from "@/components/audio/audio-provider";

const ACCOUNT_LINKS: { label: string; icon: LucideIcon; href: string }[] = [
  { label: "Bet Records", icon: Trophy, href: "/protected/profile?panel=records" },
  { label: "Invite & Earn", icon: Users, href: "/protected/invite" },
  { label: "Support", icon: Headphones, href: "/protected/support" },
  { label: "Profile", icon: User, href: "/protected/profile" },
];

export function LobbyHeader({
  email,
  isLoggedIn = true,
  games,
  onSelectGame,
  onHome,
  search,
  onSearchChange,
}: {
  email?: string;
  isLoggedIn?: boolean;
  games: RegistryGame[];
  onSelectGame: (slug: GameSlug) => void;
  onHome: () => void;
  search: string;
  onSearchChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [rendered, setRendered] = useState(false);
  const router = useRouter();
  const { openFinance, balance, currency } = useFinanceDrawer();
  const { openAuth } = useAuthModal();
  const { muted, toggleMute } = useSharedAudio();

  const openDrawer = () => {
    setRendered(true);
    requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
  };
  const closeDrawer = () => {
    setOpen(false);
    setTimeout(() => setRendered(false), 100);
  };

  // Protected destination → navigate when logged in, else open login modal.
  const goProtected = (href: string) => {
    if (isLoggedIn) router.push(href);
    else openAuth("login", { next: href });
  };

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const displayBalance =
    balance !== null
      ? balance.toLocaleString("en-PK", {
        minimumFractionDigits: balance >= 1_000 ? 0 : 2,
        maximumFractionDigits: balance >= 1_000 ? 0 : 2,
      })
      : "—";

  return (
    <>
      {/* ── Sticky header bar ──────────────────────────────────────────────── */}
      <header
        className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#101116]/90 backdrop-blur-2xl"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="mx-auto flex h-14 w-full max-w-[600px] items-center justify-between gap-2 px-3 min-[400px]:h-16 min-[400px]:gap-3 min-[400px]:px-4">
          <button onClick={onHome} className="flex shrink-0 items-center" aria-label="Home">
            <Image
              src="/brand/logo.svg"
              alt="Nex11"
              width={150}
              height={32}
              className="h-7 w-auto object-contain min-[400px]:h-9"
              priority
            />
          </button>

          <nav className="hidden" aria-label="Primary navigation">
            <button onClick={onHome} className="flex h-10 items-center gap-2 rounded-xl bg-white/[0.06] px-4 text-sm font-bold text-white">
              <Home className="h-4 w-4 text-violet-500" /> Casino
            </button>
            <button onClick={() => goProtected("/protected/offers")} className="flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white/55 transition hover:bg-white/[0.04] hover:text-white">
              <Gift className="h-4 w-4" /> Bonuses
            </button>
            <button onClick={() => goProtected("/protected/support")} className="flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white/55 transition hover:bg-white/[0.04] hover:text-white">
              <Headphones className="h-4 w-4" /> Support
            </button>
          </nav>

          <div className="hidden">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
            <input
              type="search"
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search games"
              aria-label="Search games"
              className="h-11 w-full rounded-xl border border-white/[0.07] bg-black/25 pl-10 pr-10 text-sm text-white outline-none placeholder:text-white/25 focus:border-violet-500/50 focus:ring-2 focus:ring-violet-500/10"
            />
            {search && (
              <button onClick={() => onSearchChange("")} aria-label="Clear search" className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-white/35 hover:bg-white/5 hover:text-white">
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1 min-[400px]:gap-2">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? "Turn sound on" : "Mute sound"}
              aria-pressed={muted}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] border border-white/[0.08] bg-white/[0.04] text-white/55 transition hover:border-violet-500/40 hover:text-white min-[400px]:h-10 min-[400px]:w-10 min-[400px]:rounded-xl"
            >
              {muted ? <VolumeX className="h-[18px] w-[18px]" /> : <Volume2 className="h-[18px] w-[18px]" />}
            </button>
            {isLoggedIn ? (
              <button
                onClick={() => openFinance("deposit")}
                aria-label="Wallet"
                className="group flex h-10 items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.04] py-1 pl-1 pr-3.5 transition-colors hover:border-white/20"
              >
                <span className="grid h-8 w-8 place-items-center rounded-[9px] bg-gradient-to-b from-[#8b5cf6] to-[#6d28d9] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">
                  <Wallet className="h-3.5 w-3.5" strokeWidth={2.4} />
                </span>
                <span className="flex flex-col items-start leading-none">
                  <span className="font-bp-mono text-[8px] uppercase tracking-[0.18em] text-white/40">{currency}</span>
                  {balance === null ? (
                    <span className="mt-1 h-3 w-12 animate-pulse rounded bg-white/[0.08]" />
                  ) : (
                    <span className="mt-0.5 font-bp-mono text-[13px] font-bold tabular-nums text-bp-text">{displayBalance}</span>
                  )}
                </span>
              </button>
            ) : (
              <>
                <button
                  onClick={() => openAuth("login")}
                  className="flex h-9 shrink-0 items-center whitespace-nowrap rounded-[11px] border border-white/[0.07] bg-white/[0.025] px-2 font-bp-ui text-[11px] font-semibold text-white/70 transition-colors hover:border-white/15 hover:bg-white/[0.05] hover:text-white min-[400px]:h-10 min-[400px]:border-transparent min-[400px]:bg-transparent min-[400px]:px-2 min-[400px]:text-[13px]"
                >
                  Log in
                </button>
                <button
                  onClick={() => openAuth("signup")}
                  className="flex h-9 shrink-0 items-center whitespace-nowrap rounded-[11px] bg-gradient-to-b from-violet-500 to-violet-600 px-2.5 font-bp-ui text-[11px] font-extrabold text-white shadow-[0_5px_16px_rgba(139,92,246,0.38),inset_0_1px_0_rgba(255,255,255,.2)] transition-transform active:scale-95 min-[400px]:h-10 min-[400px]:rounded-full min-[400px]:px-4 min-[400px]:text-[12px]"
                >
                  Join free
                </button>
              </>
            )}
            <button
              onClick={openDrawer}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] border border-white/[0.1] bg-white/[0.04] text-white/70 transition-colors hover:border-violet-500/50 hover:text-white min-[400px]:h-10 min-[400px]:w-10 min-[400px]:rounded-xl"
              aria-label="Open menu"
            >
              <Menu className="h-[18px] w-[18px]" />
            </button>
          </div>
        </div>
      </header>

      {/* ── Drawer + backdrop ──────────────────────────────────────────────── */}
      {rendered && (
        <div className="fixed inset-y-0 left-1/2 z-40 w-full max-w-[600px] -translate-x-1/2">
          <div
            onClick={closeDrawer}
            className={`absolute inset-0 bg-black/70 backdrop-blur-sm transition-opacity duration-300 ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
          />

          <aside
            className={`absolute inset-y-0 right-0 z-10 flex w-[min(340px,88vw)] flex-col overflow-hidden border-l border-white/[0.08] bg-[#15161c] shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? "translate-x-0" : "translate-x-full"}`}
          >
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-4 py-3.5">
              <Image
                src="/brand/logo.svg"
                alt="Nex11"
                width={110}
                height={28}
                className="h-12 lg:h-15 w-auto object-contain"
              />
              <button
                onClick={closeDrawer}
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-white/50 transition-colors hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="shrink-0 border-b border-white/[0.05] px-4 py-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/30" />
                <input
                  type="text"
                  placeholder="Search games…"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full rounded-2xl border border-white/[0.06] bg-black/30 py-2.5 pl-9 pr-3 text-sm text-white/70 outline-none placeholder:text-white/25 focus:border-violet-500/40"
                />
              </div>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-3">
              <p className="mb-1.5 px-1 text-[9px] font-bold uppercase tracking-[2.5px] text-white/25">
                Games
              </p>
              {(() => {
                const q = search.trim().toLowerCase();
                // Only live games are listed — they're the only ones openGame will open.
                const liveGames = games.filter((g) => g.status === "live");
                const items: { label: string; emoji: string | null; slug: GameSlug | null }[] = [
                  { label: "All Games", emoji: null, slug: null },
                  ...liveGames.map((g) => ({ label: g.title, emoji: g.emoji, slug: g.slug })),
                ];
                const filtered = q ? items.filter((g) => g.label.toLowerCase().includes(q)) : items;
                return filtered.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-white/30">No games found</p>
                ) : filtered.map(({ label, emoji, slug }) => (
                  <button
                    key={label}
                    onClick={() => { closeDrawer(); if (slug) onSelectGame(slug); else onHome(); }}
                    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold text-white/65 transition-colors hover:bg-white/[0.04] hover:text-bp-text"
                  >
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.06] text-base">
                      {emoji ? <span>{emoji}</span> : <LayoutGrid className="h-3.5 w-3.5 text-white" />}
                    </div>
                    {label}
                  </button>
                ));
              })()}

              <div className="my-3 border-t border-white/[0.06]" />

              <p className="mb-1.5 px-1 text-[9px] font-bold uppercase tracking-[2.5px] text-white/25">
                Account
              </p>
              {ACCOUNT_LINKS.map(({ label, icon: Icon, href }) => (
                <button
                  key={label}
                  onClick={() => { closeDrawer(); goProtected(href); }}
                  className="flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-left text-sm font-semibold text-white/65 transition-colors hover:bg-white/[0.04] hover:text-bp-text"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.04]">
                      <Icon className="h-3.5 w-3.5 text-white/50" />
                    </div>
                    {label}
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-white/20" />
                </button>
              ))}
            </nav>

            <div className="shrink-0 border-t border-white/[0.06] px-4 py-3">
              {isLoggedIn ? (
                <>
                  {email && (
                    <p className="mb-2 truncate text-center text-[11px] text-white/25">{email}</p>
                  )}
                  <div className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-black/30 px-3 py-2.5">
                    <div>
                      <p className="text-[9px] uppercase tracking-[2px] text-white/35">Balance</p>
                      {balance === null ? (
                        <div className="mt-1 h-4 w-24 animate-pulse rounded bg-white/[0.08]" />
                      ) : (
                        <p className="font-bp-mono text-sm font-bold text-bp-text">
                          {currency}{" "}
                          {balance.toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => { openFinance("deposit"); closeDrawer(); }}
                      className="rounded-xl bg-gradient-to-b from-violet-500 to-[#0863c9] px-3.5 py-1.5 font-bp-ui text-[12px] font-black text-[#ffffff] shadow-[0_2px_8px_rgba(139,92,246,0.35)]"
                    >
                      Deposit
                    </button>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => { openAuth("login"); closeDrawer(); }}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.04] py-2.5 font-bp-ui text-[13px] font-semibold text-white/70 transition-colors hover:border-white/20 hover:text-white"
                  >
                    Login
                  </button>
                  <button
                    onClick={() => { openAuth("signup"); closeDrawer(); }}
                    className="rounded-xl bg-gradient-to-b from-violet-500 to-[#0863c9] py-2.5 font-bp-ui text-[13px] font-black text-[#ffffff] shadow-[0_2px_8px_rgba(139,92,246,0.35)]"
                  >
                    Register
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
