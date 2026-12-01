"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ChevronRight, Flame, Gamepad2, Search, Sparkles, X } from "lucide-react";
import { FinanceDrawerTrigger } from "@/components/protected/finance-drawer-trigger";
import { BannerSlider } from "@/components/promotions/banner-slider";
import { LobbyPromotionToasts } from "@/components/promotions/lobby-promotion-toasts";
import { LobbyPromotionModals } from "@/components/promotions/promotion-modal-client";
import { CARD_ART, CARD_ART_POSTER } from "@/components/protected/game-card-art";
import { type GameSlug, type RegistryGame } from "@/lib/games-catalogue";
import { DailySpinWheel } from "@/components/daily-spin/daily-spin-wheel";

type BannerPromos = React.ComponentProps<typeof BannerSlider>["promos"];
type ToastPromos = React.ComponentProps<typeof LobbyPromotionToasts>["toasts"];
type ModalPromos = React.ComponentProps<typeof LobbyPromotionModals>["modals"];

// Lobby card motion tuning. The sweep occupies the first part of each loop.
const LOBBY_SHINE_DURATION_MS = 900;
const LOBBY_SHINE_LOOP_MS = 5000;
const LOBBY_SHINE_DELAY_STEP_MS = 700;
const LOBBY_SHINE_TRAVEL_PERCENT = (LOBBY_SHINE_DURATION_MS / LOBBY_SHINE_LOOP_MS) * 100;

const CATEGORIES: { key: string; label: string; slugs: GameSlug[] | null; featured?: boolean }[] = [
  { key: "all", label: "All games", slugs: null },
  { key: "popular", label: "Popular", slugs: null, featured: true },
  { key: "crash", label: "Crash", slugs: ["skyrise"] },
  { key: "instant", label: "Instant", slugs: ["lucky-seven", "jhandi-munda", "colour-prediction", "lucky-wheel", "neon-vault", "rift-runner", "starfall"] },
  { key: "slots", label: "Slots", slugs: ["nex-slots"] },
];

function GameArt({ game, poster = false }: { game: RegistryGame; poster?: boolean }) {
  if (game.slug === "neon-vault") return <GameSymbolArt theme="vault" src="/games/nex11/neon-vault-v2.webp" accent="#e9b957" label="FIVE CHAMBERS" />;
  if (game.slug === "rift-runner") return <GameSymbolArt theme="runner" src="/games/nex11/rift-runner-v2.webp" accent="#27d9ee" label="RIFT RUNNER" />;
  if (game.slug === "starfall") return <GameSymbolArt theme="starfall" src="/games/nex11/starfall-v2.webp" accent="#8ca7ff" label="STARFALL" />;
  if (game.cardImageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={game.cardImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" draggable={false} />;
  }
  const Art = (poster ? CARD_ART_POSTER[game.slug] : undefined) ?? CARD_ART[game.slug];
  return Art ? <Art /> : null;
}

function GameSymbolArt({ src, accent, label, theme }: { src: string; accent: string; label: string; theme: "vault" | "runner" | "starfall" }) {
  const backdrops = {
    vault: "radial-gradient(ellipse at 50% 47%,rgba(237,174,72,.24),transparent 40%),linear-gradient(145deg,#302313,#18130e 58%,#101116)",
    runner: "radial-gradient(ellipse at 50% 48%,rgba(22,190,220,.24),transparent 38%),linear-gradient(145deg,#092c3b,#101825 62%,#101116)",
    starfall: "radial-gradient(ellipse at 48% 42%,rgba(97,108,231,.28),transparent 42%),radial-gradient(ellipse at 78% 20%,rgba(230,82,171,.15),transparent 38%),linear-gradient(145deg,#111b3b,#121326 62%,#101116)",
  };
  const imageFilter = theme === "runner" ? "hue-rotate(-35deg) saturate(1.35)" : theme === "starfall" ? "hue-rotate(-55deg) saturate(1.2)" : "none";
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#121319]">
      <div className="absolute inset-0" style={{ background: backdrops[theme] }} />
      {theme === "vault" && <div className="absolute left-1/2 top-[45%] h-[78%] w-[78%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-amber-200/20 shadow-[inset_0_0_30px_rgba(236,177,72,.08),0_0_38px_rgba(236,177,72,.12)]" />}
      {theme === "runner" && <div className="absolute -inset-x-12 top-[42%] h-20 -rotate-[22deg] bg-[repeating-linear-gradient(90deg,transparent_0,transparent_18px,rgba(55,220,241,.13)_19px,transparent_21px)] blur-[1px]" />}
      {theme === "starfall" && <><div className="absolute inset-0 opacity-50 [background-image:radial-gradient(circle,rgba(210,221,255,.9)_1px,transparent_1.5px)] [background-size:23px_27px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_80%)]" /><div className="absolute left-1/2 top-[45%] h-[96%] w-[58%] -translate-x-1/2 -translate-y-1/2 rotate-[28deg] rounded-[50%] border border-indigo-200/20" /></>}
      <div className="absolute inset-x-[8%] top-[14%] bottom-[26%] transition duration-500 group-hover:scale-110">
        <Image src={src} alt="" fill sizes="(min-width: 640px) 220px, 45vw" className="object-contain drop-shadow-[0_12px_22px_rgba(0,0,0,.5)]" style={{ filter: imageFilter }} />
      </div>
      <div className="absolute bottom-[30%] left-1/2 h-px w-1/2 -translate-x-1/2" style={{ background: `linear-gradient(90deg,transparent,${accent}88,transparent)` }} />
      <span className="absolute left-1/2 top-[14%] -translate-x-1/2 font-bp-mono text-[8px] font-semibold uppercase tracking-[.24em]" style={{ color: accent }}>{label}</span>
    </div>
  );
}

function useGreeting() {
  // Computed after mount so server and client render the same first frame.
  const [greeting, setGreeting] = useState("Welcome back");
  useEffect(() => {
    const hour = new Date().getHours();
    setGreeting(hour < 5 ? "Good night" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
  }, []);
  return greeting;
}

function useLobbyCardVisibility(gamesKey: string) {
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const cards = Array.from(grid.querySelectorAll<HTMLElement>("[data-lg-card]"));
    if (!("IntersectionObserver" in window)) {
      cards.forEach((card) => card.setAttribute("data-inview", "true"));
      return;
    }

    cards.forEach((card) => card.setAttribute("data-inview", "false"));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        entry.target.setAttribute("data-inview", entry.isIntersecting ? "true" : "false");
      });
    }, { rootMargin: "80px 0px", threshold: 0.01 });
    cards.forEach((card) => observer.observe(card));
    return () => observer.disconnect();
  }, [gamesKey]);

  return gridRef;
}

// The first game (best cover art) sits in front; the others fan out behind it.
const FAN_POSES = [
  "left-1/2 top-0 -translate-x-1/2 z-10",
  "left-0 top-5 -rotate-[14deg] z-0",
  "right-0 top-5 rotate-[12deg] z-0",
];

function LobbyHero({ showOffer, userName, fanGames, onSelectGame }: {
  showOffer: boolean;
  userName?: string;
  fanGames: RegistryGame[];
  onSelectGame: (slug: GameSlug) => void;
}) {
  const greeting = useGreeting();
  const firstName = userName?.trim().split(/\s+/)[0];

  return (
    <div className="relative overflow-hidden rounded-[26px] border border-white/[0.08] bg-[#121119] shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
      {/* Layered backdrop: violet bloom, gold ember, fine dot grain, top hairline. */}
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_80%_70%_at_100%_0%,rgba(124,58,237,0.45),transparent_60%),radial-gradient(ellipse_60%_50%_at_0%_100%,rgba(212,166,69,0.14),transparent_60%),linear-gradient(165deg,#1c1830,#121119_55%,#0e0d13)]" />
      <div aria-hidden className="absolute inset-0 opacity-[0.35] [background-image:radial-gradient(rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(160deg,black,transparent_65%)]" />
      <div aria-hidden className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/[0.05]" />
      <div aria-hidden className="absolute -right-10 -top-10 h-44 w-44 rounded-full border border-white/[0.05]" />
      <div aria-hidden className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

      <div className="relative px-5 pb-5 pt-5 sm:px-8 sm:pt-7">
        {fanGames.length > 0 && (
          <div className="absolute right-3 top-6 h-[150px] w-[150px] sm:right-8 sm:top-8 sm:h-[190px] sm:w-[200px]">
            <div aria-hidden className="absolute inset-x-4 bottom-0 h-16 rounded-full bg-amber-400/20 blur-2xl" />
            {fanGames.map((game, index) => (
              <button
                key={game.slug}
                type="button"
                onClick={() => onSelectGame(game.slug)}
                aria-label={`Play ${game.title}`}
                className={`group absolute h-[118px] w-[88px] overflow-hidden rounded-[14px] bg-[#17181f] shadow-[0_14px_30px_rgba(0,0,0,0.55)] ring-1 ring-white/15 transition duration-300 hover:-translate-y-1 sm:h-[150px] sm:w-[112px] ${FAN_POSES[index]}`}
              >
                <div className={`absolute inset-0 bg-gradient-to-br ${game.gradient}`} />
                <div className="absolute inset-0"><GameArt game={game} /></div>
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-white/[0.06]" />
                <span className="absolute inset-x-0 bottom-1.5 truncate px-1.5 text-center text-[9px] font-semibold text-white/90">{game.title}</span>
              </button>
            ))}
          </div>
        )}

        <div className="relative max-w-[56%] sm:max-w-[60%]">
          <p className="flex items-center gap-2 text-[12px] text-white/55">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399]" />
            {greeting}{firstName ? <>, <span className="font-semibold text-white/85">{firstName}</span></> : null}
          </p>
          {showOffer && (
            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-300/20 bg-amber-300/[0.07] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-200">
              <Sparkles className="h-3 w-3" /> New player offer
            </span>
          )}
          <h1 className="mt-3 text-[27px] font-extrabold leading-[1.06] tracking-[-0.03em] text-white sm:text-[40px]">
            Your next win{" "}
            <span className="bg-gradient-to-b from-[#fff1c2] to-[#d9a441] bg-clip-text text-transparent">starts here.</span>
          </h1>
          <p className="mt-2.5 text-[12.5px] leading-relaxed text-white/50 sm:text-[14px]">Instant wallet, fair results, every round.</p>
        </div>

        <div className="relative mt-5 flex gap-2">
          <FinanceDrawerTrigger action="deposit" className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#8b5cf6] to-[#6d28d9] px-5 text-[13px] font-semibold text-white shadow-[0_10px_28px_rgba(124,58,237,0.4),inset_0_1px_0_rgba(255,255,255,0.22)] transition hover:brightness-110 active:scale-[0.98] sm:flex-none">
            {showOffer ? "Claim bonus" : "Deposit"} <ChevronRight className="h-4 w-4 opacity-70" />
          </FinanceDrawerTrigger>
          <FinanceDrawerTrigger action="withdraw" className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] px-5 text-[13px] font-semibold text-white/75 backdrop-blur transition hover:border-white/20 hover:text-white sm:flex-none">Withdraw</FinanceDrawerTrigger>
        </div>
      </div>
    </div>
  );
}

export function LobbyGrid({
  isLoggedIn,
  playerId,
  games,
  banner,
  toast,
  modal,
  onSelectGame,
  onPreloadGame,
  search,
  onSearchChange,
  userName,
}: {
  isLoggedIn: boolean;
  playerId?: string;
  games: RegistryGame[];
  banner: BannerPromos;
  toast: ToastPromos;
  modal: ModalPromos;
  onSelectGame: (slug: GameSlug) => void;
  onPreloadGame: (slug: GameSlug) => void;
  search: string;
  onSearchChange: (value: string) => void;
  userName?: string;
}) {
  const [category, setCategory] = useState("all");
  const searchRef = useRef<HTMLInputElement>(null);
  const liveGames = games.filter((game) => game.status === "live");
  const unavailableGames = games.filter((game) => game.status === "coming_soon" || game.status === "maintenance");
  const activeCategory = CATEGORIES.find((item) => item.key === category) ?? CATEGORIES[0];
  const query = search.trim().toLowerCase();
  const categoryGames = activeCategory.featured
    ? liveGames.filter((game) => game.featured)
    : activeCategory.slugs
      ? liveGames.filter((game) => activeCategory.slugs!.includes(game.slug))
      : liveGames;
  const shownGames = query
    ? categoryGames.filter((game) => `${game.title} ${game.subtitle}`.toLowerCase().includes(query))
    : categoryGames;
  const shownGamesKey = shownGames.map((game) => game.slug).join("|");
  const gamesGridRef = useLobbyCardVisibility(shownGamesKey);

  useEffect(() => {
    const focus = () => {
      searchRef.current?.focus();
      searchRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    window.addEventListener("bp:focus-games", focus);
    return () => window.removeEventListener("bp:focus-games", focus);
  }, []);

  const fanGames = [...liveGames].sort((a, b) => Number(Boolean(b.cardImageUrl)) - Number(Boolean(a.cardImageUrl))).slice(0, 3);

  return (
    <main className="relative flex-1 overflow-hidden">
      <style>{`
        @keyframes lg-shine-loop {
          0% { opacity: 0; transform: translate3d(-180%,0,0) skewX(-20deg); }
          2% { opacity: var(--lg-shine-opacity,.46); }
          ${LOBBY_SHINE_TRAVEL_PERCENT}% { opacity: 0; transform: translate3d(330%,0,0) skewX(-20deg); }
          100% { opacity: 0; transform: translate3d(330%,0,0) skewX(-20deg); }
        }
        @keyframes lg-shine-hit {
          0% { opacity: 0; transform: translate3d(-180%,0,0) skewX(-20deg); }
          9% { opacity: var(--lg-shine-opacity,.46); }
          50% { opacity: 0; transform: translate3d(330%,0,0) skewX(-20deg); }
          100% { opacity: 0; transform: translate3d(330%,0,0) skewX(-20deg); }
        }
        @keyframes lg-sparkle-twinkle {
          0%,68%,100% { opacity: 0; transform: scale(0) rotate(-18deg); }
          76% { opacity: .85; transform: scale(1) rotate(8deg); }
          86% { opacity: 0; transform: scale(.2) rotate(24deg); }
        }
        @keyframes lg-ring-breathe {
          0%,100% { opacity: .25; }
          50% { opacity: .6; }
        }
        @keyframes lg-art-float {
          0%,100% { transform: translate3d(0,0,0); }
          50% { transform: translate3d(0,-3px,0); }
        }
        @keyframes lg-live-pulse {
          0%,100% { opacity: .72; transform: scale(.82); }
          50% { opacity: 1; transform: scale(1.18); }
        }
        .lg-shine {
          animation: lg-shine-hit 1400ms cubic-bezier(.2,.7,.2,1) infinite;
          animation-delay: var(--lg-delay,0ms);
          will-change: transform,opacity;
        }
        .lg-art-float {
          animation: lg-art-float 4000ms ease-in-out infinite;
          animation-delay: var(--lg-delay,0ms);
          will-change: transform,opacity;
        }
        .lg-sparkle { animation: lg-sparkle-twinkle 4200ms ease-in-out infinite; }
        .lg-sparkle-one { animation-delay: calc(var(--lg-delay,0ms) + 900ms); }
        .lg-sparkle-two { animation-delay: calc(var(--lg-delay,0ms) + 2200ms); }
        .lg-glow-ring { animation: lg-ring-breathe 3500ms ease-in-out infinite; animation-delay: var(--lg-delay,0ms); }
        .lg-live-dot { animation: lg-live-pulse 1800ms ease-in-out infinite; animation-delay: var(--lg-delay,0ms); }
        .lg-card:not([data-inview="true"]) :is(.lg-shine,.lg-art-float,.lg-sparkle,.lg-glow-ring,.lg-live-dot) { animation-play-state: paused; }
        .lg-card:is(:hover,:focus-visible,:active) .lg-shine {
          animation: lg-shine-hit 1400ms cubic-bezier(.2,.7,.2,1) var(--lg-delay,0ms) infinite;
          animation-play-state: running;
        }
        @media (prefers-reduced-motion: reduce) {
          .lg-shine,.lg-art-float,.lg-sparkle,.lg-glow-ring,.lg-live-dot { animation: none!important; will-change: auto!important; }
        }
      `}</style>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(circle_at_15%_5%,rgba(139,92,246,0.17),transparent_38%),radial-gradient(circle_at_88%_5%,rgba(236,72,153,0.12),transparent_34%)]" />
      <div className="relative mx-auto w-full max-w-[600px] space-y-7 px-3 pb-8 pt-4 sm:px-5">
        <section className="grid gap-4">
          {banner.length > 0 && <BannerSlider promos={banner} />}
          <LobbyHero
            showOffer={banner.length === 0}
            userName={userName}
            fanGames={fanGames}
            onSelectGame={onSelectGame}
          />
        </section>

        {toast.length > 0 && <LobbyPromotionToasts toasts={toast} />}
        {modal.length > 0 && <LobbyPromotionModals modals={modal} />}

        <DailySpinWheel isLoggedIn={isLoggedIn} playerId={playerId} />

        <section id="games" className="space-y-4 scroll-mt-24">
          <div className="flex flex-col gap-3">
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/40"><Flame className="h-3 w-3 text-amber-300/80" /> Ready to play</div>
                <h2 className="mt-1 text-[22px] font-extrabold tracking-[-0.02em] text-white sm:text-[26px]">Featured games</h2>
              </div>
              <span className="pb-1 text-[11px] tabular-nums text-white/35">{shownGames.length} {shownGames.length === 1 ? "game" : "games"}</span>
            </div>
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
              <input ref={searchRef} type="search" value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Search games" aria-label="Search games" className="h-11 w-full rounded-xl border border-white/[0.07] bg-white/[0.025] pl-10 pr-10 text-[13px] text-white outline-none transition placeholder:text-white/30 focus:border-white/20 focus:bg-white/[0.04]" />
              {search && <button onClick={() => onSearchChange("")} aria-label="Clear search" className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-white/35"><X className="h-4 w-4" /></button>}
            </div>
          </div>

          <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:-mx-5 sm:px-5 [&::-webkit-scrollbar]:hidden" role="tablist" aria-label="Game categories">
            {CATEGORIES.map((item) => (
              <button key={item.key} role="tab" aria-selected={category === item.key} onClick={() => setCategory(item.key)} className={`h-9 shrink-0 rounded-full border px-4 text-[12px] font-semibold transition ${category === item.key ? "border-white bg-white text-[#111015]" : "border-white/[0.08] text-white/55 hover:border-white/20 hover:text-white"}`}>{item.label}</button>
            ))}
          </div>

          {shownGames.length === 0 ? (
            <div className="grid min-h-44 place-items-center rounded-[26px] border border-dashed border-white/10 bg-white/[0.02] text-center">
              <div><Search className="mx-auto h-6 w-6 text-white/20" /><p className="mt-3 text-sm font-bold text-white/55">No matching games</p><button onClick={() => { onSearchChange(""); setCategory("all"); }} className="mt-2 text-xs font-bold text-violet-500">Clear filters</button></div>
            </div>
          ) : (
            <div ref={gamesGridRef} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {shownGames.map((game, index) => {
                const hasLiveBadge = !game.badge || game.badge.toUpperCase() === "LIVE";
                const isLiveCard = index === 0 || hasLiveBadge;
                const glow = game.glow ?? "rgba(255,255,255,.28)";
                return (
                  <button
                    key={game.slug}
                    type="button"
                    data-lg-card
                    data-lg-live={isLiveCard ? "true" : "false"}
                    aria-label={`Play ${game.title}${game.payoutLabel ? ` · ${game.payoutLabel}` : ""}`}
                    onMouseEnter={() => onPreloadGame(game.slug)}
                    onFocus={() => onPreloadGame(game.slug)}
                    onTouchStart={() => onPreloadGame(game.slug)}
                    onClick={() => onSelectGame(game.slug)}
                    className="lg-card group relative aspect-[4/5] overflow-hidden rounded-[20px] bg-[#15161c] text-left shadow-[0_10px_28px_rgba(0,0,0,0.3)] ring-1 ring-inset ring-white/[0.07] transition duration-300 hover:-translate-y-0.5 hover:ring-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:aspect-[4/4.6]"
                    style={{
                      "--lg-delay": `${(index % 6) * LOBBY_SHINE_DELAY_STEP_MS}ms`,
                      "--lg-shine-opacity": isLiveCard ? ".68" : ".46",
                    } as React.CSSProperties}
                  >
                    <div className={`absolute inset-0 bg-gradient-to-br ${game.gradient}`} />
                    {game.glow && !["neon-vault", "rift-runner", "starfall"].includes(game.slug) && <div className="absolute inset-0 opacity-80" style={{ background: `radial-gradient(circle at 55% 35%, ${game.glow}, transparent 62%)` }} />}
                    <span aria-hidden className="lg-glow-ring pointer-events-none absolute inset-[1px] z-[5] rounded-[19px] border" style={{ borderColor: glow, boxShadow: `inset 0 0 0 1px ${glow},0 0 16px ${glow}` }} />
                    <div aria-hidden className="absolute inset-0 z-0 transition duration-500 group-hover:scale-[1.045]"><div className="lg-art-float absolute inset-0"><GameArt game={game} poster={index === 0} /></div></div>
                    <span aria-hidden className="lg-shine pointer-events-none absolute -inset-y-[10%] -left-[45%] z-10 w-[40%] bg-[linear-gradient(105deg,transparent_0%,rgba(255,255,255,.08)_22%,rgba(255,255,255,.72)_50%,rgba(255,255,255,.08)_78%,transparent_100%)] blur-[2px] mix-blend-soft-light" />
                    <svg aria-hidden viewBox="0 0 12 12" className="lg-sparkle lg-sparkle-one pointer-events-none absolute right-3 top-4 z-20 h-2.5 w-2.5" style={{ color: glow }}><path d="M6 0 7.3 4.7 12 6 7.3 7.3 6 12 4.7 7.3 0 6l4.7-1.3Z" fill="currentColor" /></svg>
                    <svg aria-hidden viewBox="0 0 12 12" className="lg-sparkle lg-sparkle-two pointer-events-none absolute right-7 top-8 z-20 h-2 w-2 text-white/75"><path d="M6 0 7.3 4.7 12 6 7.3 7.3 6 12 4.7 7.3 0 6l4.7-1.3Z" fill="currentColor" /></svg>
                    <div className="absolute inset-0 z-20 bg-gradient-to-t from-[#0b0b0f] via-[#0b0b0f]/40 via-30% to-transparent to-60%" />
                    <div className="absolute left-2.5 top-2.5 z-30 flex items-center gap-1.5 rounded-full bg-black/50 px-2 py-[3px] backdrop-blur-md"><span className={`h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399] ${isLiveCard ? "lg-live-dot" : ""}`} /><span className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/80">{game.badge ?? "Live"}</span></div>
                    <div className="absolute inset-x-0 bottom-0 z-30 p-3">
                      <div className="flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-[14px] font-bold tracking-tight text-white">{game.title}</h3>
                          {game.payoutLabel
                            ? <p className="mt-0.5 truncate text-[10px] font-medium tabular-nums text-amber-200/75">{game.payoutLabel}</p>
                            : <p className="mt-0.5 truncate text-[10px] text-white/45">{game.subtitle}</p>}
                        </div>
                        <span className="grid h-7 w-7 shrink-0 translate-y-1 place-items-center rounded-full bg-white text-[#15131a] opacity-0 shadow-lg transition group-hover:translate-y-0 group-hover:opacity-100"><Gamepad2 className="h-3.5 w-3.5" /></span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {unavailableGames.length > 0 && (
          <section className="space-y-3"><h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Coming later</h2><div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">{unavailableGames.map((game) => <div key={game.slug} className="flex min-w-52 items-center gap-3 rounded-2xl border border-white/[0.05] bg-white/[0.015] p-2.5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.04] text-lg opacity-60 grayscale">{game.emoji}</span><span><span className="block text-[13px] font-semibold text-white/60">{game.title}</span><span className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/30">{game.status === "maintenance" ? "Maintenance" : "Coming soon"}</span></span></div>)}</div></section>
        )}
      </div>
    </main>
  );
}
