"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Clock3, Trophy, X } from "lucide-react";
import type { DailySpinSegment } from "@/lib/supabase/schema";
import { dailySpinTick, dailySpinWhoosh, dailySpinWin } from "@/lib/daily-spin-audio";
import { fireWinConfetti } from "@/lib/confetti";
import { hapticTap, hapticWin } from "@/lib/haptics";
import { unlockAudio } from "@/lib/audio-manager";
import { useFinanceDrawer } from "@/components/protected/finance-drawer-provider";
import { useAviatorOpen } from "@/lib/hooks/use-aviator-open";
import {
  clearDailySpinStatus,
  DAILY_SPIN_STATUS_CACHE_MS,
  getDailySpinStatus,
  type DailySpinStatus,
  writeDailySpinStatus,
} from "@/lib/daily-spin-status.client";

type Result = { segmentIndex: number; amount: number; newBalance: number; nextResetAt: string; replayed: boolean };

async function fingerprint(): Promise<string> {
  const raw = [navigator.userAgent, navigator.language, screen.width, screen.height, Intl.DateTimeFormat().resolvedOptions().timeZone].join("|");
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  return Array.from(new Uint8Array(digest)).slice(0, 16).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

class SpinRequestError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function spin(idempotencyKey: string): Promise<Result> {
  const response = await fetch("/api/daily-spin/spin", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-device-fingerprint": await fingerprint() },
    body: JSON.stringify({ idempotencyKey }),
  });
  const body = await response.json().catch(() => ({})) as Result & { error?: string };
  if (!response.ok) throw new SpinRequestError(body.error ?? "Spin failed. Please try again.", response.status);
  return body;
}

// Wheel geometry, in SVG units (viewBox 0 0 400 400).
const C = 200;
const R_FACE = 166;
const R_BULBS = 183;
const BULBS = 24;

function polar(radius: number, angle: number) {
  const radians = (angle - 90) * Math.PI / 180;
  return { x: C + radius * Math.cos(radians), y: C + radius * Math.sin(radians) };
}

function wedge(index: number, count: number) {
  const start = index * 360 / count;
  const end = (index + 1) * 360 / count;
  const a = polar(R_FACE, start);
  const b = polar(R_FACE, end);
  return `M ${C} ${C} L ${a.x} ${a.y} A ${R_FACE} ${R_FACE} 0 ${end - start > 180 ? 1 : 0} 1 ${b.x} ${b.y} Z`;
}

function splitCountdown(resetAt: string, now: number) {
  const seconds = Math.max(0, Math.floor((new Date(resetAt).getTime() - now) / 1000));
  return [Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60), seconds % 60].map((value) => value.toString().padStart(2, "0"));
}

const formatPkr = (amount: number) => amount.toLocaleString("en-PK");
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);
const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

function Wheel({ segments, faceRef, pointerRef, spinning }: {
  segments: DailySpinSegment[];
  faceRef: React.RefObject<SVGGElement | null>;
  pointerRef: React.RefObject<SVGGElement | null>;
  spinning: boolean;
}) {
  const count = Math.max(segments.length, 1);
  const step = 360 / count;
  const top = Math.max(...segments.map((segment) => segment.amount), 0);
  const amountSize = count <= 8 ? 24 : count <= 12 ? 18 : 13;

  return (
    <svg viewBox="0 0 400 400" className="h-full w-full overflow-visible" role="img" aria-label="Prize wheel">
      <defs>
        <linearGradient id="ds-rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6dc94" />
          <stop offset=".35" stopColor="#b8862d" />
          <stop offset=".6" stopColor="#f3d27a" />
          <stop offset="1" stopColor="#7a5418" />
        </linearGradient>
        <radialGradient id="ds-depth" cx=".5" cy=".5" r=".5">
          <stop offset=".25" stopColor="#000" stopOpacity=".45" />
          <stop offset=".7" stopColor="#000" stopOpacity=".05" />
          <stop offset="1" stopColor="#000" stopOpacity=".3" />
        </radialGradient>
        <linearGradient id="ds-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".16" />
          <stop offset=".5" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="ds-hub" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#3b2a63" />
          <stop offset="1" stopColor="#120c1f" />
        </radialGradient>
        <linearGradient id="ds-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#e879f9" />
        </linearGradient>
        <filter id="ds-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodColor="#000" floodOpacity=".6" />
        </filter>
      </defs>

      {/* Rim */}
      <circle cx={C} cy={C} r={196} fill="url(#ds-rim)" />
      <circle cx={C} cy={C} r={190} fill="#140d06" />
      <circle cx={C} cy={C} r={176} fill="url(#ds-rim)" />
      {Array.from({ length: BULBS }, (_, index) => {
        const p = polar(R_BULBS, index * 360 / BULBS);
        return (
          <circle key={index} cx={p.x} cy={p.y} r={3.6} fill="#fff4cf">
            <animate attributeName="opacity" values={spinning ? "1;.25;1" : "1;.35;.35;1"} dur={spinning ? "0.45s" : "2.4s"} begin={`${(index % 4) * (spinning ? 0.11 : 0.6)}s`} repeatCount="indefinite" />
          </circle>
        );
      })}

      {/* Rotating face */}
      <g ref={faceRef} style={{ transformOrigin: "200px 200px", willChange: spinning ? "transform" : "auto" }}>
        <circle cx={C} cy={C} r={R_FACE + 4} fill="#0d0a14" />
        {segments.map((segment, index) => (
          <path key={`w-${index}`} d={wedge(index, count)} fill={segment.color} />
        ))}
        <circle cx={C} cy={C} r={R_FACE} fill="url(#ds-depth)" />
        {segments.map((_, index) => {
          const end = polar(R_FACE, index * step);
          const peg = polar(R_FACE - 7, index * step);
          return (
            <g key={`d-${index}`}>
              <line x1={C} y1={C} x2={end.x} y2={end.y} stroke="#e9c46a" strokeOpacity=".55" strokeWidth="1.4" />
              <circle cx={peg.x} cy={peg.y} r={3.4} fill="#f6dc94" stroke="#6b4a14" strokeWidth="1" />
            </g>
          );
        })}
        {segments.map((segment, index) => {
          const isTop = segment.amount === top;
          return (
            <g key={`t-${index}`} transform={`rotate(${(index + 0.5) * step} ${C} ${C})`}>
              <text x={C} y={C - 128} textAnchor="middle" fontSize={amountSize} fontWeight={800} fill={isTop ? "#fde68a" : "#fff"} style={{ fontVariantNumeric: "tabular-nums", letterSpacing: "-0.02em" }} filter="url(#ds-shadow)">
                {formatPkr(segment.amount)}
              </text>
              <text x={C} y={C - 128 + amountSize * 0.72} textAnchor="middle" fontSize={9} fontWeight={700} fill="#fff" fillOpacity=".6" letterSpacing="2">
                {isTop ? "TOP PRIZE" : "PKR"}
              </text>
            </g>
          );
        })}
        <circle cx={C} cy={C} r={R_FACE} fill="url(#ds-gloss)" />
      </g>

      {/* Hub */}
      <g filter="url(#ds-shadow)">
        <circle cx={C} cy={C} r={44} fill="url(#ds-rim)" />
        <circle cx={C} cy={C} r={37} fill="url(#ds-hub)" />
        <text x={C} y={C + 13} textAnchor="middle" fontSize={38} fontWeight={900} fill="url(#ds-logo)" fontStyle="italic">N</text>
      </g>

      {/* Pointer */}
      <g ref={pointerRef} style={{ transformOrigin: "200px 14px", transition: "transform 90ms ease-out" }} filter="url(#ds-shadow)">
        <path d="M 200 52 L 184 14 A 16 16 0 0 1 216 14 Z" fill="url(#ds-rim)" stroke="#5c3d0e" strokeWidth="1.5" />
        <circle cx={200} cy={16} r={5} fill="#1a1208" />
      </g>
    </svg>
  );
}

export function DailySpinWheel({ isLoggedIn, playerId }: { isLoggedIn: boolean; playerId?: string }) {
  const aviatorOpen = useAviatorOpen();
  const queryClient = useQueryClient();
  const finance = useFinanceDrawer();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["daily-spin-status", playerId],
    queryFn: () => getDailySpinStatus(playerId!),
    enabled: isLoggedIn && Boolean(playerId) && !aviatorOpen,
    staleTime: DAILY_SPIN_STATUS_CACHE_MS,
    gcTime: DAILY_SPIN_STATUS_CACHE_MS,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const faceRef = useRef<SVGGElement | null>(null);
  const pointerRef = useRef<SVGGElement | null>(null);
  const rotationRef = useRef(0);
  const frameRef = useRef<number | null>(null);
  const lastHapticRef = useRef(0);
  const requestKey = useRef<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [displayAmount, setDisplayAmount] = useState(0);
  const [collecting, setCollecting] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("nex11:open-daily-spin", show);
    return () => window.removeEventListener("nex11:open-daily-spin", show);
  }, []);
  // Re-check availability once the midnight PKT reset passes.
  useEffect(() => {
    if (!aviatorOpen && playerId && data && !data.available && !spinning && now >= new Date(data.nextResetAt).getTime()) {
      clearDailySpinStatus(playerId);
      void refetch();
    }
  }, [data, now, spinning, refetch, aviatorOpen, playerId]);
  useEffect(() => {
    if (!data?.available || aviatorOpen) return;
    const key = `daily-spin-auto:${data.nextResetAt.slice(0, 10)}`;
    try { if (sessionStorage.getItem(key)) return; } catch { return; }
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      const pwaOpen = Boolean(document.querySelector('[aria-labelledby="install-nex11-title"]'));
      if (!pwaOpen || tries > 30) {
        window.clearInterval(timer);
        try { sessionStorage.setItem(key, "1"); } catch { /* storage unavailable */ }
        if (!pwaOpen) setOpen(true);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [data?.available, data?.nextResetAt, aviatorOpen]);
  useEffect(() => () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); }, []);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape" && !spinning) setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", onKey); };
  }, [open, spinning]);
  useEffect(() => {
    if (!open || !faceRef.current) return;
    faceRef.current.style.transform = `rotate(${rotationRef.current}deg)`;
  }, [open, data?.segments]);
  useEffect(() => {
    if (!result) { setDisplayAmount(0); return; }
    const started = performance.now();
    let frame = 0;
    const count = (time: number) => {
      const progress = Math.min(1, (time - started) / 1100);
      setDisplayAmount(Math.round(result.amount * easeOutQuart(progress)));
      if (progress < 1) frame = requestAnimationFrame(count);
    };
    frame = requestAnimationFrame(count);
    return () => cancelAnimationFrame(frame);
  }, [result]);

  const segments = useMemo(() => data?.segments ?? [], [data?.segments]);
  const prizes = useMemo(() => [...segments].sort((a, b) => a.amount - b.amount), [segments]);
  const topPrize = prizes.at(-1)?.amount ?? 5000;
  const lowPrize = prizes[0]?.amount ?? 25;
  const mutation = useMutation({ mutationFn: spin });

  function tickPointer() {
    const pointer = pointerRef.current;
    if (!pointer) return;
    pointer.style.transform = "rotate(-14deg)";
    window.setTimeout(() => { pointer.style.transform = "rotate(0deg)"; }, 60);
  }

  async function startSpin() {
    if (spinning || !data?.available || segments.length === 0) return;
    if (finance.totalDeposited === null) return;
    if (finance.totalDeposited <= 0) {
      setOpen(false);
      finance.openFinance("deposit");
      return;
    }
    await unlockAudio();
    requestKey.current ??= crypto.randomUUID();
    setResult(null);
    setSpinning(true);
    void dailySpinWhoosh();
    try {
      const won = await mutation.mutateAsync(requestKey.current);
      const step = 360 / segments.length;
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const duration = reduced ? 700 : 6200;
      const fullTurns = reduced ? 1 : 6 + Math.floor(Math.random() * 3);
      const offset = (Math.random() - 0.5) * step * 0.5;
      const from = rotationRef.current;
      const normalized = ((from % 360) + 360) % 360;
      const landing = 360 - (won.segmentIndex + 0.5) * step + offset;
      const travel = fullTurns * 360 + ((landing - normalized + 360) % 360);
      // Run slightly past the target, then settle back like a pointer catching a peg.
      const overshoot = reduced ? 0 : step * 0.14;
      const settleAt = 0.9;
      const start = performance.now();
      let lastAngle = from;
      let lastTime = start;
      let lastPeg = Math.floor(from / step);
      const animate = (time: number) => {
        const p = Math.min(1, (time - start) / duration);
        const angle = p < settleAt
          ? from + (travel + overshoot) * easeOutQuart(p / settleAt)
          : from + travel + overshoot * (1 - easeInOutSine((p - settleAt) / (1 - settleAt)));
        const velocity = Math.abs(angle - lastAngle) / Math.max(0.001, (time - lastTime) / 1000);
        const peg = Math.floor(angle / step);
        if (peg !== lastPeg) {
          lastPeg = peg;
          tickPointer();
          void dailySpinTick(velocity / 100);
          if (p < settleAt && time - lastHapticRef.current >= 45) { lastHapticRef.current = time; hapticTap(); }
        }
        lastAngle = angle; lastTime = time; rotationRef.current = angle;
        if (faceRef.current) faceRef.current.style.transform = `rotate(${angle}deg)`;
        if (p < 1) { frameRef.current = requestAnimationFrame(animate); return; }
        rotationRef.current = from + travel;
        setSpinning(false); setResult(won); requestKey.current = null;
        void dailySpinWin(won.amount >= 1000); hapticWin(); fireWinConfetti();
        if (won.amount >= 1000) window.setTimeout(fireWinConfetti, 300);
        queryClient.setQueryData<DailySpinStatus>(["daily-spin-status", playerId], (old) => {
          if (!old) return old;
          const updated = { ...old, available: false, lastPrize: won.amount, nextResetAt: won.nextResetAt };
          if (playerId) writeDailySpinStatus(playerId, updated);
          return updated;
        });
        finance.refresh();
      };
      frameRef.current = requestAnimationFrame(animate);
    } catch (spinError) {
      setSpinning(false);
      // Already claimed or blocked: this key can never succeed, so drop it and resync.
      if (spinError instanceof SpinRequestError && spinError.status < 500) requestKey.current = null;
      if (playerId) clearDailySpinStatus(playerId);
      void refetch();
    }
  }

  function collect() {
    setCollecting(true);
    window.setTimeout(() => {
      setCollecting(false); setResult(null); setOpen(false); finance.refresh();
      void queryClient.invalidateQueries({ queryKey: ["daily-spin-status", playerId] });
      void queryClient.invalidateQueries({ queryKey: ["wallet-summary"] });
    }, 650);
  }

  if (!isLoggedIn || (data && !data.enabled)) return null;

  const [hh, mm, ss] = splitCountdown(data?.nextResetAt ?? new Date(now).toISOString(), now);
  const isTopWin = result ? result.amount === topPrize : false;

  const modal = (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[200] flex items-end justify-center bg-black/80 backdrop-blur-md sm:items-center sm:p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={(event) => { if (event.target === event.currentTarget && !spinning) setOpen(false); }}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="daily-spin-title"
            className="relative max-h-[100dvh] w-full max-w-[420px] overflow-y-auto rounded-t-[28px] border border-white/[0.08] bg-[#0f0d15] shadow-[0_40px_120px_rgba(0,0,0,.9)] sm:rounded-[28px]"
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 30, opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_50%_0%,rgba(124,58,237,.22),transparent_70%)]" />

            <header className="relative flex items-start justify-between px-5 pb-1 pt-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[.22em] text-amber-300/80">Daily reward</p>
                <h2 id="daily-spin-title" className="mt-1 text-[22px] font-extrabold tracking-tight text-white">Free Spin</h2>
                <p className="mt-0.5 text-[13px] text-white/50">Every spin wins. Up to <span className="font-semibold text-amber-200">PKR {formatPkr(topPrize)}</span></p>
              </div>
              <button type="button" onClick={() => !spinning && setOpen(false)} disabled={spinning} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-white/60 transition hover:bg-white/10 hover:text-white disabled:opacity-30">
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="relative mx-auto mt-3 aspect-square w-[86%] max-w-[330px]">
              <div className="absolute inset-[6%] rounded-full bg-amber-400/10 blur-2xl" />
              <div className="relative h-full w-full">
                {segments.length > 0
                  ? <Wheel segments={segments} faceRef={faceRef} pointerRef={pointerRef} spinning={spinning} />
                  : <div className="h-full w-full animate-pulse rounded-full bg-white/[0.04]" />}
              </div>
            </div>

            <section className="relative px-5 pt-5">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-[.16em] text-white/40">Prizes</p>
                <p className="text-[11px] text-white/35">PKR {formatPkr(lowPrize)} – {formatPkr(topPrize)}</p>
              </div>
              <ul className="grid grid-cols-4 gap-1.5">
                {prizes.map((prize, index) => {
                  const isTop = prize.amount === topPrize;
                  const won = result && !spinning && result.amount === prize.amount;
                  return (
                    <li key={`${prize.amount}-${index}`} className={`relative overflow-hidden rounded-xl border px-2 py-2 text-center transition ${won ? "border-amber-300/70 bg-amber-300/10" : isTop ? "border-amber-300/30 bg-gradient-to-b from-amber-300/10 to-transparent" : "border-white/[0.06] bg-white/[0.025]"}`}>
                      <span className="absolute inset-x-0 top-0 h-[2px]" style={{ background: prize.color }} />
                      <span className="block text-[9px] font-semibold tracking-wider text-white/40">{isTop ? "TOP" : "PKR"}</span>
                      <span className={`block text-[13px] font-bold tabular-nums ${isTop ? "text-amber-200" : "text-white"}`}>{formatPkr(prize.amount)}</span>
                    </li>
                  );
                })}
              </ul>
            </section>

            <footer className="relative px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
              {error && <p className="mb-3 text-center text-sm text-rose-300">{error.message}</p>}
              {mutation.error && !spinning && <p className="mb-3 text-center text-sm text-rose-300">{mutation.error.message}</p>}
              {data?.available || spinning ? (
                <button type="button" onClick={startSpin} disabled={spinning || isLoading || finance.totalDeposited === null} className="relative h-14 w-full overflow-hidden rounded-2xl bg-gradient-to-b from-[#f6d27a] to-[#c8922e] text-[15px] font-extrabold uppercase tracking-[.08em] text-[#2a1a04] shadow-[0_10px_30px_rgba(234,179,8,.25),inset_0_1px_0_rgba(255,255,255,.5)] transition active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-70">
                  {spinning ? "Good luck…" : "Spin for free"}
                </button>
              ) : data ? (
                <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.05]"><Clock3 className="h-4 w-4 text-white/60" /></span>
                      <div>
                        <p className="text-[13px] font-semibold text-white">Next spin unlocks in</p>
                        <p className="text-[11px] text-white/40">{data.lastPrize != null ? `Last win: PKR ${formatPkr(data.lastPrize)}` : "Resets daily at midnight PKT"}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 font-mono text-[15px] font-bold tabular-nums text-white" aria-label={`${hh} hours ${mm} minutes ${ss} seconds`}>
                      {[hh, mm, ss].map((part, index) => (
                        <span key={index} className="flex items-center gap-1">
                          <span className="rounded-md bg-black/40 px-1.5 py-1">{part}</span>
                          {index < 2 && <span className="text-white/30">:</span>}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-14 w-full animate-pulse rounded-2xl bg-white/[0.04]" />
              )}
              <p className="mt-3 text-center text-[10px] text-white/30">One free spin per player per day · Prizes credited instantly</p>
            </footer>

            <AnimatePresence>
              {result && (
                <motion.div className="absolute inset-0 z-30 grid place-items-center bg-[#0b0910]/95 p-6 text-center backdrop-blur-md" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <motion.div initial={{ scale: .9, y: 10 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", damping: 18, stiffness: 260 }} className="w-full">
                    <div className="relative mx-auto grid h-24 w-24 place-items-center">
                      <div className="absolute inset-0 rounded-full bg-amber-400/25 blur-2xl" />
                      <div className="relative grid h-20 w-20 place-items-center rounded-full bg-gradient-to-b from-[#f6d27a] to-[#b7801f] shadow-[inset_0_2px_0_rgba(255,255,255,.45),0_10px_30px_rgba(0,0,0,.5)]">
                        <Trophy className="h-9 w-9 text-[#3a2405]" strokeWidth={2.2} />
                      </div>
                    </div>
                    <p className="mt-5 text-[11px] font-bold uppercase tracking-[.24em] text-amber-300/80">{isTopWin ? "Top prize" : "You won"}</p>
                    <p className="mt-2 bg-gradient-to-b from-[#fff3c4] to-[#e0a93a] bg-clip-text text-[44px] font-extrabold leading-none tracking-tight text-transparent tabular-nums">
                      <span className="mr-1.5 align-top text-lg">PKR</span>{formatPkr(displayAmount)}
                    </p>
                    <p className="mt-3 text-sm text-white/50">Added to your balance. Come back tomorrow for another spin.</p>
                    <button type="button" onClick={collect} disabled={collecting} className="mt-7 h-14 w-full rounded-2xl bg-gradient-to-b from-[#f6d27a] to-[#c8922e] text-[15px] font-extrabold uppercase tracking-[.08em] text-[#2a1a04] shadow-[0_10px_30px_rgba(234,179,8,.25),inset_0_1px_0_rgba(255,255,255,.5)] disabled:opacity-70">
                      {collecting ? "Collecting…" : "Collect"}
                    </button>
                    {collecting && Array.from({ length: 12 }, (_, index) => <motion.i key={index} className="absolute left-1/2 top-1/2 h-4 w-4 rounded-full border border-yellow-100 bg-amber-400 shadow-[0_0_10px_#fbbf24]" initial={{ x: (index - 6) * 9, y: 70, scale: 1, opacity: 1 }} animate={{ x: 125 + (index % 3) * 8, y: -250 - (index % 4) * 9, scale: .35, opacity: 0 }} transition={{ duration: .58, delay: index * .018, ease: [0.22, 1, 0.36, 1] }} />)}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="group relative w-full overflow-hidden rounded-[22px] border border-white/[0.07] bg-[linear-gradient(120deg,#1c1528,#121018_60%,#0f0e13)] p-4 text-left transition hover:border-amber-300/25">
        <div className="pointer-events-none absolute -right-10 -top-16 h-44 w-44 rounded-full bg-[conic-gradient(from_0deg,#7c3aed,#c026d3,#db2777,#d97706,#4f46e5,#7c3aed)] opacity-[.12] blur-[1px] transition duration-700 group-hover:rotate-45" />
        <div className="relative flex items-center gap-3.5">
          <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[conic-gradient(#7c3aed_0_12.5%,#c026d3_0_25%,#4f46e5_0_37.5%,#db2777_0_50%,#6d28d9_0_62.5%,#9333ea_0_75%,#be185d_0_87.5%,#d97706_0)] p-[3px] shadow-[0_0_0_2px_#d4a645]">
            <span className="grid h-4 w-4 place-items-center rounded-full bg-[#d4a645]" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 text-[15px] font-bold text-white">
              Daily Free Spin
              {data?.available && <span className="rounded-full bg-amber-300 px-1.5 py-[1px] text-[9px] font-extrabold tracking-wider text-[#2a1a04]">READY</span>}
            </span>
            <span className="mt-0.5 block text-xs text-white/50">
              {isLoading ? "Checking your reward…" : data?.available ? `Win PKR ${formatPkr(lowPrize)} – ${formatPkr(topPrize)} every day` : `Next spin in ${hh}:${mm}:${ss}`}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 text-white/40 transition group-hover:translate-x-0.5 group-hover:text-white/70" />
        </div>
      </button>
      {mounted && createPortal(modal, document.body)}
    </>
  );
}
