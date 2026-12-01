"use client";

import { useEffect, useRef, useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PaymentMethodLogo } from "@/components/payment-method-logo";
import { useToast } from "@/components/ui/toast-provider";
import { useRouter } from "next/navigation";
import { ArrowUpRight, BadgeCheck, Check, CircleDollarSign, Lock, ShieldCheck, Wallet } from "lucide-react";
import { playClick } from "@/lib/sound";
import {
  trackWithdrawal,
  withdrawalSentToast,
  withdrawalSubmittedToast,
} from "@/lib/withdrawal-tracker";
import {
  MIN_WITHDRAWAL,
  MAX_WITHDRAWAL,
  WITHDRAW_MIN_TOTAL_DEPOSIT,
  fmtPkr,
} from "@/lib/finance-limits";
import { maskPaymentDestination } from "@/lib/payment-privacy";

const SANDBOX = process.env.NEXT_PUBLIC_SANDBOX_MODE === "true";

const METHOD_META: Record<string, { label: string; placeholder: string }> = {
  jazzcash:    { label: "JazzCash",  placeholder: "03001234567" },
  easypaisa:   { label: "Easypaisa", placeholder: "03001234567" },
  crypto_usdt: { label: "USDT",      placeholder: "Wallet address" },
  crypto_eth:  { label: "ETH",       placeholder: "0x..." },
};
const inputCls = "w-full bg-white/[0.03] border border-white/[0.07] rounded-full px-5 py-3.5 text-sm text-bp-text placeholder:text-white/25 focus:outline-none focus:border-violet-500/50 transition-colors";
const primaryModalButtonCls = "min-h-14 w-full rounded-2xl border border-fuchsia-300/20 bg-[linear-gradient(135deg,#6d28d9_0%,#8b5cf6_48%,#d946ef_100%)] px-5 text-sm font-black tracking-[0.04em] text-white shadow-[0_12px_30px_rgba(126,34,206,0.34),inset_0_1px_0_rgba(255,255,255,0.28)] transition-[transform,filter,opacity] hover:brightness-110 active:scale-[0.975] disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none";

type Step = "form" | "submitting";

/**
 * While the request is in flight the sheet walks through what the server is
 * doing — checking, reserving the amount, handing it on. Each stage is shown
 * for at least a beat so a fast response doesn't flash the screen.
 */
const STAGE_AT_MS = [0, 700, 1500];
const MIN_SUBMIT_MS = 1800;
const CONFIRM_BEAT_MS = 450;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface WithdrawSheetProps {
  open: boolean;
  onClose: () => void;
  balance: number;
  /** Lifetime deposits — withdrawals stay locked below WITHDRAW_MIN_TOTAL_DEPOSIT. */
  totalDeposited?: number;
  /** Optional: switch the drawer over to the deposit flow from the locked screen. */
  onDeposit?: () => void;
}

export function WithdrawSheet({ open, onClose, balance, totalDeposited = 0, onDeposit }: WithdrawSheetProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [mode, setMode]               = useState<"manual" | "auto" | null>(null);
  const [availableMethods, setAvailableMethods] = useState<{ gateway: string; logo: string | null }[]>([]);
  const [method, setMethod]           = useState("jazzcash");
  const [amount, setAmount]           = useState("");
  const [destination, setDestination] = useState("");
  const [accountName, setAccountName] = useState("");
  const [error, setError]             = useState<string | null>(null);
  const [step, setStep]               = useState<Step>("form");
  const [submitStage, setSubmitStage] = useState(0);
  // Bumped on every reset, so a request still in flight when the sheet is
  // closed can tell it no longer owns the screen.
  const attemptRef = useRef(0);

  // Whatever the server says can actually be paid out right now: the admin's
  // enabled accounts in manual mode, the gateway's supported wallets in auto.
  const visibleMethods = availableMethods.map((a) => ({
    id: a.gateway,
    label: METHOD_META[a.gateway]?.label ?? a.gateway,
    placeholder: METHOD_META[a.gateway]?.placeholder ?? "Account / address",
    logo: a.logo,
  }));

  const selectedMethod =
    visibleMethods.find((m) => m.id === method) ??
    visibleMethods[0] ?? { id: "", label: "your account", placeholder: "Account / address", logo: null };

  const eligible = totalDeposited >= WITHDRAW_MIN_TOTAL_DEPOSIT;
  const remainingToUnlock = Math.max(0, WITHDRAW_MIN_TOTAL_DEPOSIT - totalDeposited);

  // Load payment mode + available withdrawal methods whenever the sheet opens.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/withdrawals/methods", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        setMode(data.mode === "auto" ? "auto" : "manual");
        setAvailableMethods(Array.isArray(data.methods) ? data.methods : []);
      } catch { /* ignore transient errors */ }
    })();
    return () => { cancelled = true; };
  }, [open]);

  // Keep the selected method valid once the available list resolves.
  useEffect(() => {
    if (mode === null) return;
    const ids = visibleMethods.map((m) => m.id);
    if (ids.length && !ids.includes(method)) setMethod(ids[0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, availableMethods]);

  const announceSent = (sent: { amount: number; methodLabel: string }) => {
    const t = withdrawalSentToast(sent);
    toast(t.message, "success", { description: t.description, duration: 7000 });
  };

  const reset = () => {
    attemptRef.current += 1;
    setMethod("jazzcash");
    setAmount("");
    setDestination("");
    setAccountName("");
    setError(null);
    setStep("form");
    setSubmitStage(0);
  };

  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = async () => {
    if (!eligible) {
      setError(`Withdrawals unlock after PKR ${fmtPkr(WITHDRAW_MIN_TOTAL_DEPOSIT)} in total deposits.`);
      return;
    }
    const amt = Number(amount);
    if (!amt || amt < MIN_WITHDRAWAL) { setError(`Minimum withdrawal is PKR ${fmtPkr(MIN_WITHDRAWAL)}.`); return; }
    if (amt > MAX_WITHDRAWAL)         { setError(`Maximum withdrawal is PKR ${fmtPkr(MAX_WITHDRAWAL)}.`); return; }
    if (amt > balance)       { setError("Amount exceeds your available balance."); return; }
    if (!destination.trim()) { setError(`Enter your ${selectedMethod.label} account or address.`); return; }
    // The gateway rejects a payout without a payee name, so it is required
    // wherever the payout is dispatched automatically.
    if (mode === "auto" && !accountName.trim()) { setError("Enter the account holder's name."); return; }

    const attempt = ++attemptRef.current;
    const live = () => attemptRef.current === attempt;
    const sent = { amount: amt, methodLabel: selectedMethod.label };

    setError(null);
    setSubmitStage(0);
    setStep("submitting");
    const stageTimers = STAGE_AT_MS.slice(1).map((at, i) =>
      setTimeout(() => { if (live()) setSubmitStage(i + 1); }, at)
    );
    const minShown = wait(MIN_SUBMIT_MS);

    // Back to the form with the reason, unless the sheet was closed meanwhile.
    const fail = (message: string) => {
      if (!live()) return;
      setStep("form");
      setError(message);
    };

    // Tick every stage off before moving on, so the hand-off reads as finished.
    const finishStages = async () => {
      if (!live()) return false;
      setSubmitStage(STAGE_AT_MS.length);
      await wait(CONFIRM_BEAT_MS);
      return live();
    };

    try {
      const res  = await fetch("/api/withdrawals/initiate", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({
          method,
          amount: amt,
          destination: destination.trim(),
          accountName: accountName.trim(),
        }),
      });
      const data = await res.json();
      await minShown;

      if (!res.ok) {
        fail(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      // Sandbox or instantly completed — the money is already out.
      if (data.sandbox || data.status === "completed") {
        router.refresh();
        if (await finishStages()) handleClose();
        announceSent(sent);
        return;
      }

      // Submitted and waiting to be paid out. There's nothing more for the
      // player to do here, so the sheet closes; the finance provider's watcher
      // posts the "sent" toast once it has actually been paid.
      trackWithdrawal({ id: data.withdrawalId, ...sent });
      if (await finishStages()) handleClose();
      const t = withdrawalSubmittedToast(sent);
      toast(t.message, "success", { description: t.description, duration: 6000 });

    } catch {
      await minShown;
      fail("Unable to reach payment service. Please check your connection and try again.");
    } finally {
      stageTimers.forEach(clearTimeout);
    }
  };

  const submitStages = [
    { label: "Checking your details", urdu: "آپ کی تفصیلات چیک کی جا رہی ہیں" },
    { label: `Reserving PKR ${fmtPkr(Number(amount) || 0)} from your balance`, urdu: "رقم آپ کے بیلنس میں محفوظ کی جا رہی ہے" },
    {
      label: mode === "auto" ? `Sending to ${selectedMethod.label}` : "Submitting your request",
      urdu: mode === "auto" ? "رقم آپ کے اکاؤنٹ میں بھیجی جا رہی ہے" : "آپ کی درخواست جمع کی جا رہی ہے",
    },
  ];

  return (
    <BottomSheet open={open} onClose={handleClose} title="Withdraw">
      <div className="px-4 pb-5 space-y-4">

        {SANDBOX && mode === "auto" && step === "form" && eligible && (
          <div className="rounded-full border border-violet-500/25 bg-violet-500/10 py-2 text-center text-[11px] font-semibold text-violet-500">
            SANDBOX — withdrawals complete instantly
          </div>
        )}

        {/* ── LOCKED (deposit threshold not met) ────────── */}
        {step === "form" && !eligible && totalDeposited <= 0 && (
          <div className="space-y-4 pt-1">
            <section className="relative overflow-hidden rounded-[28px] border border-amber-300/[0.16] bg-[linear-gradient(145deg,rgba(45,23,66,0.9),rgba(12,10,20,0.98)_62%)] px-5 py-6 text-center shadow-[0_18px_45px_rgba(0,0,0,0.3)]">
              <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-fuchsia-500/15 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-20 -left-12 h-44 w-44 rounded-full bg-amber-400/10 blur-3xl" />
              <div className="relative mx-auto h-20 w-20">
                <span className="absolute inset-0 rounded-full border border-dashed border-amber-300/30" />
                <span className="absolute inset-2 rounded-full border border-violet-300/15 bg-violet-400/10 shadow-[0_0_34px_rgba(139,92,246,0.22)]" />
                <span className="absolute inset-0 grid place-items-center">
                  <Wallet className="h-7 w-7 text-amber-300" />
                </span>
                <span className="absolute right-0 top-1 h-3 w-3 rounded-full border-2 border-[#17101f] bg-amber-300 shadow-[0_0_12px_rgba(253,224,71,0.7)]" />
              </div>
              <div className="relative mt-4 inline-flex items-center gap-1.5 rounded-full border border-amber-300/15 bg-amber-300/[0.06] px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.16em] text-amber-200/70">
                <Lock className="h-3 w-3" /> Withdrawal locked
              </div>
              <h3 className="relative mt-3 text-lg font-black text-white">Make your first deposit</h3>
              <p dir="rtl" lang="ur" className="relative mt-2 text-[15px] font-bold leading-7 text-amber-200">
                رقم نکلوانے کے لیے پہلے ڈپازٹ کریں
              </p>
              <p className="relative mx-auto mt-2 max-w-sm text-xs leading-5 text-white/40">
                Your first deposit activates secure withdrawals on this account.
              </p>
              <div className="relative mt-5 grid grid-cols-3 gap-2 border-t border-white/[0.06] pt-4">
                {[
                  ["01", "Deposit", "رقم جمع کریں"],
                  ["02", "Play", "گیم کھیلیں"],
                  ["03", "Withdraw", "رقم نکلوائیں"],
                ].map(([number, label, urdu]) => (
                  <div key={number} className="rounded-2xl border border-white/[0.06] bg-white/[0.025] px-2 py-3">
                    <span className="font-mono text-[9px] font-black text-amber-300/70">{number}</span>
                    <span className="mt-1 block text-[10px] font-bold text-white/60">{label}</span>
                    <span dir="rtl" lang="ur" className="mt-1 block text-[10px] text-white/35">{urdu}</span>
                  </div>
                ))}
              </div>
            </section>

            {onDeposit && (
              <button
                onClick={() => { playClick(); onDeposit(); }}
                className={`${primaryModalButtonCls} flex items-center justify-between text-left`}
              >
                <span>
                  <span className="block">Deposit now</span>
                  <span dir="rtl" lang="ur" className="mt-0.5 block text-left text-[11px] font-semibold tracking-normal text-white/60">ابھی رقم جمع کریں</span>
                </span>
                <ArrowUpRight className="h-5 w-5" />
              </button>
            )}
          </div>
        )}

        {step === "form" && !eligible && totalDeposited > 0 && (
          <div className="space-y-4 pt-1">
            <section className="relative overflow-hidden rounded-[28px] border border-violet-300/[0.14] bg-[linear-gradient(145deg,rgba(41,23,66,0.92),rgba(12,10,20,0.98)_66%)] p-5 shadow-[0_18px_45px_rgba(0,0,0,0.28)]">
              <div className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full bg-violet-500/20 blur-3xl" />
              <div className="relative flex items-start gap-4">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-violet-300/20 bg-violet-400/10 text-violet-300 shadow-[0_8px_28px_rgba(124,58,237,0.2)]">
                  <Lock className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[9px] font-black uppercase tracking-[0.18em] text-violet-300/55">Unlock in progress</p>
                  <h3 className="mt-1 text-base font-black text-white">Withdrawals are almost ready</h3>
                  <p dir="rtl" lang="ur" className="mt-1 text-right text-[13px] font-semibold leading-6 text-white/70">
                    رقم نکلوانے کی سہولت جلد فعال ہو جائے گی
                  </p>
                </div>
              </div>
              <div className="relative mt-5 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.17em] text-white/35">Deposited so far</p>
                  <p className="mt-1 font-bp-mono text-xl font-black text-white">PKR {fmtPkr(totalDeposited)}</p>
                </div>
                <p className="font-mono text-[10px] font-bold text-violet-300/70">
                  {fmtPkr(totalDeposited)} / {fmtPkr(WITHDRAW_MIN_TOTAL_DEPOSIT)}
                </p>
              </div>
              <div className="relative mt-3 h-2 overflow-hidden rounded-full bg-white/[0.07] p-[1px]">
                <div
                  className="h-full rounded-full bg-[linear-gradient(90deg,#7c3aed,#d946ef,#f4c95d)] shadow-[0_0_16px_rgba(217,70,239,0.45)] transition-all"
                  style={{ width: `${Math.min(100, (totalDeposited / WITHDRAW_MIN_TOTAL_DEPOSIT) * 100)}%` }}
                />
              </div>
              <div className="relative mt-4 rounded-2xl border border-amber-300/10 bg-amber-300/[0.04] px-4 py-3">
                <p className="text-[11px] text-white/45">Deposit <span className="font-black text-amber-300">PKR {fmtPkr(remainingToUnlock)}</span> more to unlock.</p>
                <p dir="rtl" lang="ur" className="mt-1 text-right text-[12px] font-semibold text-white/70">
                  مزید {fmtPkr(remainingToUnlock)} روپے جمع کریں تاکہ رقم نکلوا سکیں
                </p>
              </div>
              <div className="relative mt-4 flex items-center justify-between border-t border-white/[0.06] pt-4">
                <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/30">Available balance</span>
                <span className="font-bp-mono text-sm font-black text-violet-300">PKR {balance.toLocaleString()}</span>
              </div>
            </section>

            {onDeposit && (
              <button
                onClick={() => { playClick(); onDeposit(); }}
                className={`${primaryModalButtonCls} flex items-center justify-between text-left`}
              >
                <span>
                  <span className="block">Complete your deposit</span>
                  <span dir="rtl" lang="ur" className="mt-0.5 block text-left text-[11px] font-semibold tracking-normal text-white/60">مطلوبہ رقم جمع کریں</span>
                </span>
                <ArrowUpRight className="h-5 w-5" />
              </button>
            )}
          </div>
        )}

        {/* ── FORM ──────────────────────────────────────── */}
        {step === "form" && eligible && (
          <>
            {/* Balance */}
            <section className="relative overflow-hidden rounded-[28px] border border-emerald-300/[0.14] bg-[linear-gradient(135deg,rgba(11,57,47,0.55),rgba(17,12,29,0.98)_58%,rgba(43,21,63,0.92))] p-5 shadow-[0_18px_45px_rgba(0,0,0,0.28)]">
              <div className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full bg-fuchsia-500/15 blur-3xl" />
              <div className="relative flex items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/15 bg-emerald-400/[0.07] px-2.5 py-1.5 text-[9px] font-black uppercase tracking-[0.14em] text-emerald-300/80">
                    <BadgeCheck className="h-3.5 w-3.5" /> Ready to withdraw
                  </div>
                  <p dir="rtl" lang="ur" className="mt-3 text-left text-[13px] font-semibold text-white/65">آپ کی دستیاب رقم</p>
                </div>
                <div className="grid h-11 w-11 place-items-center rounded-2xl border border-amber-300/15 bg-amber-300/[0.06] text-amber-300">
                  <CircleDollarSign className="h-5 w-5" />
                </div>
              </div>
              <p className="relative mt-2 font-bp-mono text-[34px] font-black leading-none text-white">
                <span className="mr-2 text-xs font-bold text-white/35">PKR</span>{balance.toLocaleString()}
              </p>
              <div className="relative mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[10px] text-white/35">
                <span>Secure payout balance</span>
                <span dir="rtl" lang="ur">محفوظ رقم نکلوائی</span>
              </div>
            </section>

            {/* Method */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Withdrawal method</p>
                <p dir="rtl" lang="ur" className="text-[12px] font-semibold text-white/50">رقم وصول کرنے کا طریقہ</p>
              </div>
              {mode === null ? (
                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="h-14 animate-pulse rounded-full border border-white/[0.06] bg-white/[0.03]" />
                  ))}
                </div>
              ) : visibleMethods.length === 0 ? (
                <div className="rounded-[28px] border border-white/[0.07] py-6 text-center text-sm text-white/50"
                  style={{ background: "rgba(255,255,255,0.02)" }}>
                  No withdrawal methods are available right now.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  {visibleMethods.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => { playClick(); setMethod(m.id); setDestination(""); }}
                      className={`flex items-center gap-2.5 rounded-full border py-2.5 pl-3 pr-4 text-sm font-bold transition-all active:scale-[0.97]
                        ${method === m.id
                          ? "border-violet-500 text-bp-text shadow-[0_0_24px_rgba(139,92,246,0.3)]"
                          : "border-white/[0.07] text-white/55 hover:border-white/[0.14] hover:text-bp-text"
                        }`}
                      style={{ background: method === m.id ? "rgba(139,92,246,0.08)" : "rgba(255,255,255,0.02)" }}
                    >
                      <span
                        className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border-2 ${method === m.id ? "border-violet-500" : "border-white/20"}`}
                        aria-hidden="true"
                      >
                        {method === m.id && <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />}
                      </span>
                      <PaymentMethodLogo gateway={m.id} label={m.label} src={m.logo} size={26} />
                      <span className="min-w-0 truncate">{m.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Amount */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Amount (PKR)</p>
                <p dir="rtl" lang="ur" className="text-[12px] font-semibold text-white/50">کتنی رقم نکلوانی ہے؟</p>
              </div>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-white/35">PKR</span>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={`${fmtPkr(MIN_WITHDRAWAL)} – ${fmtPkr(MAX_WITHDRAWAL)}`}
                  className={`${inputCls} pl-14`}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {[25, 50, 75, 100].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => { playClick(); setAmount(String(Math.floor((balance * pct) / 100))); }}
                    className="rounded-full border border-white/[0.1] bg-white/[0.03] px-4 py-2 text-xs font-black text-bp-text transition-all hover:border-violet-500/50 hover:bg-violet-500/10 active:scale-95"
                  >
                    {pct === 100 ? "Max" : `${pct}%`}
                  </button>
                ))}
              </div>
              {Number(amount) > 0 && Number(amount) <= balance && (
                <div className="flex items-center justify-between gap-3 rounded-xl bg-white/[0.025] px-3 py-2 text-[10px] text-white/35">
                  <span>Balance after: PKR {(balance - Number(amount)).toLocaleString()}</span>
                  <span dir="rtl" lang="ur">باقی رقم</span>
                </div>
              )}
            </div>

            {/* Destination */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
                  {selectedMethod.label} account / address
                </p>
                <p dir="rtl" lang="ur" className="text-[12px] font-semibold text-white/50">اکاؤنٹ نمبر یا ایڈریس</p>
              </div>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder={selectedMethod.placeholder}
                className={`${inputCls} font-mono`}
              />
            </div>

            {/* Account holder — the payout is rejected if this doesn't match */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">
                  Account holder name
                  {mode !== "auto" && <span className="ml-1 text-white/25">(optional)</span>}
                </p>
                <p dir="rtl" lang="ur" className="text-[12px] font-semibold text-white/50">اکاؤنٹ ہولڈر کا نام</p>
              </div>
              <input
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="Name registered on the account"
                className={inputCls}
              />
              <div className="flex items-center gap-2 rounded-xl border border-amber-300/[0.08] bg-amber-300/[0.035] px-3 py-2.5 text-[10px] text-white/35">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-amber-300/65" />
                <span>Must match your {selectedMethod.label} account · <span dir="rtl" lang="ur">نام اکاؤنٹ کے مطابق ہونا چاہیے</span></span>
              </div>
            </div>

            {error && (
              <div
                className="rounded-2xl border border-bp-lose/20 px-4 py-3 text-xs font-semibold text-bp-lose"
                style={{ background: "rgba(255,93,115,0.07)" }}
              >
                <p>{error}</p>
                <p dir="rtl" lang="ur" className="mt-1 text-right text-[11px] font-medium text-white/55">براہ کرم درج کی گئی معلومات دوبارہ چیک کریں۔</p>
              </div>
            )}

            <button
              disabled={!eligible || visibleMethods.length === 0}
              onClick={() => { playClick(); handleSubmit(); }}
              className={`${primaryModalButtonCls} flex items-center justify-between text-left`}
            >
              <span>
                <span className="block">Request withdrawal</span>
                <span dir="rtl" lang="ur" className="mt-0.5 block text-left text-[11px] font-semibold tracking-normal text-white/60">رقم نکلوانے کی درخواست دیں</span>
              </span>
              <ArrowUpRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* ── SUBMITTING (request in flight) ────────────── */}
        {step === "submitting" && (
          <div className="py-4 space-y-5" aria-live="polite">
            <div className="flex flex-col items-center text-center">
              <div className="relative h-[88px] w-[88px]">
                {/* A spinning arc around the method's own logo. */}
                <svg
                  viewBox="0 0 88 88"
                  className="absolute inset-0 h-full w-full animate-spin [animation-duration:1.4s]"
                  aria-hidden
                >
                  <circle cx="44" cy="44" r="40" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="4" />
                  <circle
                    cx="44" cy="44" r="40" fill="none" stroke="#8b5cf6" strokeWidth="4"
                    strokeLinecap="round" strokeDasharray="70 182"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <PaymentMethodLogo
                    gateway={selectedMethod.id}
                    label={selectedMethod.label}
                    src={selectedMethod.logo}
                    size={44}
                  />
                </div>
              </div>

              <p className="mt-4 text-base font-black text-bp-text">
                {submitStage >= submitStages.length ? "Request received" : "Processing your withdrawal"}
              </p>
              <p dir="rtl" lang="ur" className="mt-1 text-[13px] font-semibold text-white/55">
                {submitStage >= submitStages.length ? "آپ کی درخواست موصول ہو گئی ہے" : "آپ کی رقم نکلوانے کی درخواست پر کام جاری ہے"}
              </p>
              <p className="mt-1 font-mono text-2xl font-black text-violet-500">
                PKR {fmtPkr(Number(amount) || 0)}
              </p>
              <p className="mt-1 max-w-full truncate text-xs text-white/40">
                to {selectedMethod.label} · <span className="font-mono">{maskPaymentDestination(destination)}</span>
              </p>
            </div>

            <ol
              className="space-y-3 rounded-[28px] border border-white/[0.07] p-5"
              style={{ background: "rgba(255,255,255,0.02)" }}
            >
              {submitStages.map((stage, i) => (
                <SubmitStage
                  key={i}
                  label={stage.label}
                  urdu={stage.urdu}
                  state={i < submitStage ? "done" : i === submitStage ? "active" : "todo"}
                />
              ))}
            </ol>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-white/35">
              <ShieldCheck className="h-3.5 w-3.5 text-bp-win/70" />
              Secured — this only takes a moment · محفوظ کارروائی
            </p>
          </div>
        )}

      </div>
    </BottomSheet>
  );
}

function SubmitStage({ label, urdu, state }: { label: string; urdu: string; state: "done" | "active" | "todo" }) {
  return (
    <li className="flex items-center gap-3">
      {state === "done" ? (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-bp-win/15 text-bp-win animate-in zoom-in-50 duration-200">
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      ) : state === "active" ? (
        <span className="h-6 w-6 shrink-0 animate-spin rounded-full border-2 border-violet-500/20 border-t-violet-500" />
      ) : (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-white/[0.1]">
          <span className="h-1.5 w-1.5 rounded-full bg-white/15" />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span
          className={`block text-sm transition-colors ${
          state === "active" ? "font-semibold text-bp-text" : state === "done" ? "text-white/60" : "text-white/30"
          }`}
        >
          {label}
        </span>
        <span
          dir="rtl"
          lang="ur"
          className={`mt-0.5 block text-right text-[11px] transition-colors ${state === "active" ? "font-semibold text-white/65" : state === "done" ? "text-white/40" : "text-white/20"}`}
        >
          {urdu}
        </span>
      </span>
    </li>
  );
}
