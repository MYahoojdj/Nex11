"use client";

import { ArrowLeft, LogOut, Play, Plus, WalletCards } from "lucide-react";
import { GameModal } from "./game-modal";

function formatBalance(balance: number): string {
  return balance.toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function GameExitWarning({
  open,
  balance,
  onClose,
  onDeposit,
  onReturnToLobby,
}: {
  open: boolean;
  balance: number;
  onClose: () => void;
  onDeposit: () => void;
  onReturnToLobby: () => void;
}) {
  return (
    <GameModal open={open} onClose={onClose} variant="exit" title="Game paused.">
      <div className="grid gap-3 sm:grid-cols-[.82fr_1.18fr] sm:gap-4">
        <div className="relative overflow-hidden rounded-[22px] border border-[#f6d27a]/20 bg-[linear-gradient(145deg,rgba(246,210,122,.11),rgba(255,255,255,.025))] p-4">
          <div aria-hidden className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#f6d27a]/10 blur-2xl" />
          <div className="relative flex items-center gap-2 text-[10px] font-bold uppercase tracking-[1.8px] text-white/38">
            <span className="grid h-8 w-8 place-items-center rounded-xl border border-[#f6d27a]/20 bg-[#f6d27a]/10 text-[#f6d27a]"><WalletCards className="h-4 w-4" /></span>
            Available balance
          </div>
          <div className="relative mt-5 font-bp-mono text-[10px] uppercase tracking-[2px] text-[#f6d27a]/55">PKR</div>
          <div className="relative mt-1 break-all font-bp-mono text-[24px] font-extrabold leading-none text-[#fff1b8] sm:text-[26px]">{formatBalance(balance)}</div>
          <div className="relative mt-4 flex items-center gap-1.5 text-[10px] text-emerald-300/65"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />Wallet synced</div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button onClick={onClose} type="button" className="group flex min-h-[58px] w-full items-center justify-between rounded-[18px] bg-[linear-gradient(135deg,#8b5cf6,#6d28d9)] px-4 text-left shadow-[0_12px_30px_rgba(124,58,237,.3),inset_0_1px_0_rgba(255,255,255,.2)] transition hover:brightness-110 active:scale-[.99]">
            <span><span className="block text-[13px] font-extrabold text-white">Continue playing</span><span className="mt-0.5 block text-[10px] text-white/55">Return to the current game</span></span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white transition group-hover:translate-x-0.5"><Play className="ml-0.5 h-4 w-4" fill="currentColor" /></span>
          </button>

          <button onClick={onDeposit} type="button" className="group flex min-h-[52px] w-full items-center justify-between rounded-[17px] border border-[#f6d27a]/22 bg-[#f6d27a]/[.07] px-4 text-left transition hover:border-[#f6d27a]/40 hover:bg-[#f6d27a]/10 active:scale-[.99]">
            <span className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-xl bg-[#f6d27a]/12 text-[#f6d27a]"><Plus className="h-4 w-4" /></span><span><span className="block text-[12px] font-bold text-[#fff1b8]">Add funds</span><span className="block text-[9px] text-white/35">Deposit from your wallet</span></span></span>
            <ArrowLeft className="h-3.5 w-3.5 rotate-180 text-[#f6d27a]/55 transition group-hover:translate-x-0.5" />
          </button>

          <button onClick={onReturnToLobby} type="button" className="group flex min-h-[48px] w-full items-center justify-between rounded-[17px] border border-white/[0.07] bg-white/[0.025] px-4 text-left transition hover:border-rose-400/25 hover:bg-rose-400/[.05] active:scale-[.99]">
            <span className="flex items-center gap-2.5"><LogOut className="h-4 w-4 text-white/35 transition group-hover:text-rose-300" /><span className="text-[11px] font-semibold text-white/48 transition group-hover:text-white/70">Leave for lobby</span></span>
            <span className="font-bp-mono text-[9px] uppercase tracking-[1.4px] text-white/22">Exit</span>
          </button>
        </div>
      </div>
    </GameModal>
  );
}
