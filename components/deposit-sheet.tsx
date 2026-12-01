"use client";

import { useEffect, useRef, useState } from "react";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { PaymentMethodLogo } from "@/components/payment-method-logo";
import { useRouter } from "next/navigation";
import { BadgeCheck, CheckCircle, XCircle, Copy, Check, CircleDollarSign, Clock, ImagePlus, ShieldCheck, ArrowUpRight, Radio, RotateCcw, Smartphone } from "lucide-react";
import { playClick } from "@/lib/sound";
import { compressImage } from "@/lib/image";
import { MIN_DEPOSIT, MAX_DEPOSIT, fmtPkr } from "@/lib/finance-limits";

const SANDBOX = process.env.NEXT_PUBLIC_SANDBOX_MODE === "true";

const GATEWAY_META: Record<string, { label: string; tab: "online" | "crypto" }> = {
  jazzcash: { label: "JazzCash", tab: "online" },
  easypaisa: { label: "Easypaisa", tab: "online" },
  crypto_usdt: { label: "USDT", tab: "crypto" },
  crypto_eth: { label: "ETH", tab: "crypto" },
};

const PRESETS = [ 2000,3000, 5000, 10000, 20000];

type Step = "method" | "amount" | "checkout" | "redirect" | "waiting" | "done" | "failed";

interface DepositMethod {
  id: string;
  gateway: string;
  label: string;
  account_title: string | null;
  account_number: string | null;
  wallet_address: string | null;
  network: string | null;
  logo: string | null;
  instructions: string | null;
}

/** Auto mode: a live gateway, and whether it needs a wallet number from us. */
interface AutoGateway {
  gateway: string;
  requiresAccount: boolean;
}

interface DepositSheetProps {
  open: boolean;
  onClose: () => void;
  includePaddingBottom?: boolean;
}

const inputCls = "w-full bg-white/[0.03] border border-white/[0.07] rounded-full px-5 py-3.5 text-sm text-bp-text placeholder:text-white/25 focus:outline-none focus:border-violet-500/50 transition-colors";
const primaryModalButtonCls = "min-h-14 w-full rounded-2xl border border-fuchsia-300/20 bg-[linear-gradient(135deg,#6d28d9_0%,#8b5cf6_48%,#d946ef_100%)] px-5 text-sm font-black tracking-[0.04em] text-white shadow-[0_12px_30px_rgba(126,34,206,0.34),inset_0_1px_0_rgba(255,255,255,0.28)] transition-[transform,filter,opacity] hover:brightness-110 active:scale-[0.975] disabled:pointer-events-none disabled:opacity-40 disabled:shadow-none";
const secondaryModalButtonCls = "min-h-12 w-full rounded-2xl border border-white/[0.1] bg-white/[0.045] px-5 text-sm font-bold text-white/70 transition-all hover:border-violet-300/25 hover:bg-violet-400/[0.09] hover:text-white active:scale-[0.975]";

export function DepositSheet({ includePaddingBottom = true, open, onClose }: DepositSheetProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"manual" | "auto" | null>(null);
  const [methods, setMethods] = useState<DepositMethod[]>([]);
  const [gateways, setGateways] = useState<AutoGateway[]>([]);
  const [tab, setTab] = useState<"online" | "crypto">("online");
  const [gateway, setGateway] = useState<string | null>(null);
  const [accountId, setAccountId] = useState<string | null>(null); // manual: selected account
  const [amount, setAmount] = useState<number | "">("");
  const [custom, setCustom] = useState("");
  const [phone, setPhone] = useState("");
  const [step, setStep] = useState<Step>("method");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [cryptoInfo, setCryptoInfo] = useState<{ address: string; network: string } | null>(null);
  // Auto flow: SolidPay hands back a hosted checkout URL to send the player to.
  const [redirectUrl, setRedirectUrl] = useState<string | null>(null);
  // Manual flow
  const [proof, setProof] = useState("");
  const [proofLoading, setProofLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const proofInputRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const finalAmount = amount || Number(custom);
  const isCrypto = gateway?.startsWith("crypto");
  const isFiat = !isCrypto;

  const stopPolling = () => {
    if (pollRef.current) { clearInterval(pollRef.current); pollRef.current = null; }
  };

  useEffect(() => () => stopPolling(), []);

  // Load the payment mode + available manual accounts whenever the sheet opens.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/deposits/methods", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const nextMode = data.mode === "auto" ? "auto" : "manual";
        const nextAccounts: DepositMethod[] = Array.isArray(data.accounts) ? data.accounts : [];
        const nextGateways: AutoGateway[] = Array.isArray(data.gateways) ? data.gateways : [];

        setMode(nextMode);
        setMethods(nextAccounts);
        setGateways(nextGateways);

        // Land on a tab that actually has methods behind it.
        const tabs = new Set<string>(
          (nextMode === "manual"
            ? nextAccounts.map((a) => a.gateway)
            : nextGateways.map((g) => g.gateway)
          ).map((g) => GATEWAY_META[g]?.tab ?? "online")
        );
        if (tabs.size && !tabs.has(tab)) setTab(tabs.has("online") ? "online" : "crypto");
      } catch { /* ignore transient errors */ }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const startPolling = (id: string) => {
    stopPolling();
    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch(`/api/deposits/status/${id}`);
        const data = await res.json();
        if (data.status === "confirmed") { stopPolling(); setStep("done"); router.refresh(); }
        if (data.status === "failed" || data.status === "cancelled") { stopPolling(); setStep("failed"); }
      } catch { /* ignore transient errors */ }
    }, 3000);
  };

  const reset = () => {
    stopPolling();
    setTab("online"); setGateway(null); setAmount(""); setCustom(""); setPhone("");
    setStep("method"); setError(null); setCryptoInfo(null); setRedirectUrl(null);
    setProof(""); setProofLoading(false); setCopied(false);
    setAccountId(null);
  };

  const handleClose = () => { reset(); onClose(); };

  // Manual: every active deposit account is its own selectable option (two
  // JazzCash numbers show as two cards). Auto: the fixed gateway list.
  const methodOptions =
    mode === "manual"
      ? methods.map((m) => ({
        key: m.id,
        gateway: m.gateway,
        label: GATEWAY_META[m.gateway]?.label ?? m.label,
        subtitle: m.account_title || m.account_number || m.wallet_address || null,
        tab: GATEWAY_META[m.gateway]?.tab ?? "online",
        logo: m.logo,
      }))
      : gateways.map(({ gateway: id }) => ({
        key: id,
        gateway: id,
        label: GATEWAY_META[id]?.label ?? id,
        subtitle: null as string | null,
        tab: GATEWAY_META[id]?.tab ?? "online",
        logo: null as string | null,
      }));

  const availableTabs = Array.from(new Set(methodOptions.map((m) => m.tab)));
  const visibleMethods = methodOptions.filter((m) => m.tab === tab);
  const selectedKey = mode === "manual" ? accountId : gateway;
  const selectedAccount = mode === "manual" ? (methods.find((m) => m.id === accountId) ?? null) : null;
  const gatewayLabel = gateway ? (GATEWAY_META[gateway]?.label ?? gateway) : "";
  // Only the direct-push channels need the wallet number from us — the hosted
  // cashier asks for it on its own page, so asking here as well is friction.
  const needsPhone =
    mode === "auto" &&
    !!gateway &&
    (gateways.find((g) => g.gateway === gateway)?.requiresAccount ?? false);

  const validateAmount = () => {
    if (!finalAmount) { setError("Enter an amount"); return false; }
    if (finalAmount < MIN_DEPOSIT) { setError(`Minimum deposit is PKR ${fmtPkr(MIN_DEPOSIT)}`); return false; }
    if (finalAmount > MAX_DEPOSIT) { setError(`Maximum deposit is PKR ${fmtPkr(MAX_DEPOSIT)}`); return false; }
    return true;
  };

  // Amount step "next" — manual goes to checkout, auto submits to the gateway.
  const handleAmountNext = () => {
    setError(null);
    if (!validateAmount()) return;
    if (mode === "manual") { setStep("checkout"); return; }
    if (needsPhone && !phone) { setError("Enter your mobile number"); return; }
    handleAutoSubmit();
  };

  const handleProofPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofLoading(true); setError(null);
    try {
      setProof(await compressImage(file, { maxDim: 1280, quality: 0.6 }));
    } catch {
      setError("Could not process the screenshot. Try another image.");
    } finally {
      setProofLoading(false);
      e.target.value = "";
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* clipboard unavailable */ }
  };

  const handleManualSubmit = async () => {
    if (!gateway || !validateAmount()) return;
    if (!proof) { setError("Please attach your payment screenshot."); return; }

    setLoading(true); setError(null);
    try {
      const res = await fetch("/api/deposits/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gateway, accountId, amount: finalAmount, proof }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");

      setStep("waiting");
      startPolling(data.depositId);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleAutoSubmit = async () => {
    if (!gateway || !finalAmount) return;
    if (needsPhone && !phone) { setError("Enter your mobile number"); return; }

    setLoading(true); setError(null);
    try {
      const res = await fetch("/api/deposits/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gateway, phone, amount: finalAmount }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed");

      if (data.sandbox || data.status === "confirmed") {
        setStep("done"); router.refresh(); return;
      }
      if (data.cryptoAddress) {
        setCryptoInfo({ address: data.cryptoAddress, network: data.network });
      }
      // Hosted checkout: keep polling here while the player pays in the tab
      // that opens, so this sheet flips to "done" the moment it confirms.
      if (data.redirectUrl) {
        setRedirectUrl(data.redirectUrl);
        setStep("redirect");
        startPolling(data.depositId);
        return;
      }
      setStep("waiting");
      startPolling(data.depositId);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={handleClose} title="Deposit">
      <div className={`px-4 space-y-4 ${includePaddingBottom ? "pb-5" : "pb-4"}`}>

        {/* Step indicator */}
        {(step === "method" || step === "amount" || step === "checkout") && (
          <div className="flex items-center gap-2" aria-hidden="true">
            {(["method", "amount", "checkout"] as const).map((st, i) => {
              const cur = step === "method" ? 0 : step === "amount" ? 1 : 2;
              return (
                <span key={st} className="flex flex-1 items-center gap-2">
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-black transition-all ${i <= cur ? "bg-violet-500 text-white shadow-[0_0_12px_rgba(139,92,246,0.7)]" : "border border-white/15 text-white/35"}`}>{i + 1}</span>
                  <span className={`h-1 flex-1 rounded-full ${i < cur ? "bg-violet-500" : "bg-white/10"}`} />
                </span>
              );
            })}
          </div>
        )}

        {SANDBOX && mode === "auto" && (
          <div className="rounded-full border border-violet-500/25 bg-violet-500/10 py-2 text-center text-[11px] font-semibold text-violet-500">
            SANDBOX — deposits confirm instantly, no real payment
          </div>
        )}

        {/* ── METHOD ─────────────────────────────────── */}
        {step === "method" && (
          <>
            <section className="relative overflow-hidden rounded-[26px] border border-violet-300/[0.13] bg-[linear-gradient(140deg,rgba(55,29,83,0.86),rgba(13,10,23,0.96)_66%)] px-4 py-4">
              <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-fuchsia-500/15 blur-3xl" />
              <div className="relative flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.17em] text-violet-300/55">
                    <ShieldCheck className="h-3.5 w-3.5" /> Secure wallet funding
                  </div>
                  <h3 className="mt-2 text-base font-black text-white">Choose how you want to pay</h3>
                  <p dir="rtl" lang="ur" className="mt-1 text-left text-[13px] font-semibold text-white/65">ادائیگی کا طریقہ منتخب کریں</p>
                </div>
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-amber-300/15 bg-amber-300/[0.06] text-amber-300">
                  <CircleDollarSign className="h-5 w-5" />
                </div>
              </div>
            </section>

            {mode === null ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-2.5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-[72px] animate-pulse rounded-[24px] border border-white/[0.06] bg-white/[0.03]"
                    />
                  ))}
                </div>
                <div className="h-14 animate-pulse rounded-full bg-white/[0.04]" />
              </div>
            ) : methodOptions.length === 0 ? (
              <div className="rounded-[28px] border border-white/[0.07] px-5 py-8 text-center text-sm text-white/50"
                style={{ background: "rgba(255,255,255,0.02)" }}>
                <p className="font-bold text-white/65">No deposit methods are available right now.</p>
                <p dir="rtl" lang="ur" className="mt-2 text-[13px] font-semibold leading-6 text-white/55">اس وقت رقم جمع کرنے کا کوئی طریقہ دستیاب نہیں ہے۔</p>
                <p className="mt-2 text-[11px] text-white/30">Please try again later or contact support.</p>
              </div>
            ) : (
              <>
                {availableTabs.length > 1 && (
                  <div className="flex gap-1 rounded-full border border-white/[0.08] bg-white/[0.03] p-1">
                    {(["online", "crypto"] as const)
                      .filter((t) => availableTabs.includes(t))
                      .map((t) => (
                        <button
                          key={t}
                          onClick={() => { setTab(t); setGateway(null); }}
                          className={`flex-1 rounded-full py-2.5 text-xs font-bold uppercase tracking-wider transition-all
                            ${tab === t ? "bg-violet-500 text-white shadow-[0_0_20px_rgba(139,92,246,0.5)]" : "text-white/40 hover:text-white/70"}`}
                        >
                          <span>{t === "online" ? "Online" : "Crypto"}</span>
                          <span dir="rtl" lang="ur" className="ml-1.5 text-[10px] font-semibold normal-case tracking-normal opacity-60">
                            {t === "online" ? "آن لائن" : "کرپٹو"}
                          </span>
                        </button>
                      ))}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  {visibleMethods.map((m) => (
                    <button
                      key={m.key}
                      onClick={() => { playClick(); setGateway(m.gateway); setAccountId(mode === "manual" ? m.key : null); }}
                      className={`relative flex flex-col items-center justify-center gap-1 rounded-[24px] border px-2 py-4 text-sm font-bold transition-all active:scale-[0.97]
                        ${selectedKey === m.key
                          ? "border-violet-500 bg-violet-500/10 text-bp-text shadow-[0_0_24px_rgba(139,92,246,0.3)]"
                          : "border-white/[0.07] text-white/55 hover:border-white/[0.14] hover:text-bp-text"
                        }`}
                      style={{ background: selectedKey === m.key ? "rgba(139,92,246,0.08)" : "rgba(255,255,255,0.02)" }}
                    >
                      <span
                        className={`absolute right-3 top-3 grid h-4 w-4 place-items-center rounded-full border-2 ${selectedKey === m.key ? "border-violet-500" : "border-white/20"}`}
                        aria-hidden="true"
                      >
                        {selectedKey === m.key && <span className="h-1.5 w-1.5 rounded-full bg-violet-500" />}
                      </span>
                      <span className="flex flex-col items-center gap-2">
                        <PaymentMethodLogo gateway={m.gateway} label={m.label} src={m.logo} size={40} />
                        {m.label}
                      </span>
                      {/* {m.subtitle && (
                        <span className="max-w-full truncate text-[10px] font-normal text-white/40">{m.subtitle}</span>
                      )} */}
                    </button>
                  ))}
                </div>

                {selectedKey && (
                  <button
                    onClick={() => { playClick(); setError(null); setStep("amount"); }}
                    className={`${primaryModalButtonCls} flex items-center justify-between text-left`}
                  >
                    <span>
                      <span className="block">Continue with {gatewayLabel}</span>
                      <span dir="rtl" lang="ur" className="mt-0.5 block text-left text-[11px] font-semibold tracking-normal text-white/60">{gatewayLabel} کے ساتھ جاری رکھیں</span>
                    </span>
                    <ArrowUpRight className="h-5 w-5" />
                  </button>
                )}
              </>
            )}
          </>
        )}

        {/* ── AMOUNT (+ PHONE for auto fiat) ─────────── */}
        {step === "amount" && (
          <>
            <button
              onClick={() => { playClick(); setError(null); setStep("method"); }}
              className="rounded-full border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-xs font-bold text-white/60 hover:bg-white/[0.08] hover:text-white transition-colors"
            >
              ← Back
            </button>

            <div>
              <section className="relative mb-4 overflow-hidden rounded-[28px] border border-amber-300/[0.15] bg-[linear-gradient(140deg,rgba(55,29,83,0.9),rgba(14,11,24,0.98)_62%)] p-5 text-center shadow-[0_16px_40px_rgba(0,0,0,0.26)]">
                <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-fuchsia-500/15 blur-3xl" />
                <div className="relative mx-auto mb-3 flex w-fit items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.035] px-3 py-1.5">
                  <PaymentMethodLogo gateway={gateway ?? ""} label={gatewayLabel} src={selectedAccount?.logo} size={22} />
                  <span className="text-[10px] font-bold text-white/55">{gatewayLabel}</span>
                </div>
                <p className="relative text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Choose deposit amount</p>
                <p dir="rtl" lang="ur" className="relative mt-1 text-[13px] font-semibold text-amber-200/75">جمع کروائی جانے والی رقم منتخب کریں</p>
                <p className="relative mt-2 font-bp-mono text-[38px] font-black leading-none text-white">
                  <span className="mr-1.5 text-sm text-white/40">PKR</span>
                  {finalAmount ? Number(finalAmount).toLocaleString() : "0"}
                </p>
              </section>
              <div className="flex flex-wrap justify-center gap-2">
                {PRESETS.map((p) => (
                  <button
                    key={p}
                    onClick={() => { playClick(); setAmount(p); setCustom(""); }}
                    className={`rounded-full border px-5 py-2.5 text-center transition-all active:scale-95
                      ${amount === p
                        ? "border-violet-500 bg-violet-500 shadow-[0_0_20px_rgba(139,92,246,0.5)]"
                        : "border-white/[0.1] hover:border-white/[0.2]"
                      }`}
                    style={{ background: amount === p ? undefined : "rgba(255,255,255,0.03)" }}
                  >
                    <div className={`text-sm font-black ${amount === p ? "text-white" : "text-bp-text"}`}>
                      {p >= 1000 ? `${p / 1000}k` : p}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">Custom amount</p>
                <p dir="rtl" lang="ur" className="text-[12px] font-semibold text-white/50">اپنی رقم درج کریں</p>
              </div>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-white/35">PKR</span>
                <input
                  type="number"
                  value={custom}
                  placeholder={`Custom amount (${fmtPkr(MIN_DEPOSIT)}–${fmtPkr(MAX_DEPOSIT)})`}
                  onChange={(e) => { setCustom(e.target.value); setAmount(""); }}
                  className={`${inputCls} pl-14`}
                />
              </div>
            </div>

            {needsPhone && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Your {gatewayLabel} number</p>
                  <p dir="rtl" lang="ur" className="text-[12px] font-semibold text-white/50">اپنا موبائل نمبر درج کریں</p>
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  placeholder="03001234567"
                  onChange={(e) => setPhone(e.target.value)}
                  className={inputCls}
                />
                <p className="text-[11px] text-white/30">You&apos;ll receive an approval request on this number · اسی نمبر پر ادائیگی کی درخواست آئے گی</p>
              </div>
            )}

            {error && (
              <div className="rounded-2xl border border-bp-lose/20 bg-bp-lose/8 px-4 py-2.5 text-xs font-semibold text-bp-lose"
                style={{ background: "rgba(255,93,115,0.07)" }}>
                <p>{error}</p>
                <p dir="rtl" lang="ur" className="mt-1 text-right text-[11px] font-medium text-white/55">براہ کرم رقم اور دی گئی معلومات دوبارہ چیک کریں۔</p>
              </div>
            )}

            <button
              disabled={!finalAmount || loading}
              onClick={() => { playClick(); handleAmountNext(); }}
              className={`${primaryModalButtonCls} flex items-center justify-between text-left`}
            >
              <span>
                <span className="block">{loading ? "Processing…" : mode === "manual" ? "Continue to payment" : `Deposit PKR ${finalAmount || "—"}`}</span>
                <span dir="rtl" lang="ur" className="mt-0.5 block text-left text-[11px] font-semibold tracking-normal text-white/60">{loading ? "کارروائی جاری ہے" : "ادائیگی کے لیے آگے بڑھیں"}</span>
              </span>
              <ArrowUpRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* ── CHECKOUT (manual) ──────────────────────── */}
        {step === "checkout" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <button
                onClick={() => { playClick(); setError(null); setStep("amount"); }}
                className="rounded-full border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-xs font-bold text-white/60 transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                ← Back
              </button>
            </div>

            {/* Transfer pass */}
            <section className="relative overflow-hidden rounded-[28px] border border-amber-300/[0.18] bg-[linear-gradient(145deg,rgba(48,25,68,0.92),rgba(15,11,25,0.98)_58%,rgba(38,18,50,0.94))] p-5 shadow-[0_18px_45px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.07)]">
              <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-fuchsia-500/15 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full bg-amber-400/10 blur-3xl" />

              <div className="relative flex items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="rounded-[15px] bg-white p-1 shadow-[0_8px_24px_rgba(0,0,0,0.35)]">
                    <PaymentMethodLogo
                      gateway={gateway ?? ""}
                      label={gatewayLabel}
                      src={selectedAccount?.logo}
                      size={42}
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[9px] font-black uppercase tracking-[0.18em] text-white/35">Pay with</p>
                    <p className="truncate text-sm font-black text-white">{gatewayLabel}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[9px] font-black uppercase tracking-[0.18em] text-amber-200/50">Exact amount</p>
                  <p className="mt-1 font-bp-mono text-xl font-black text-amber-300">PKR {Number(finalAmount).toLocaleString()}</p>
                </div>
              </div>

              <div className="relative my-4 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

              <div className="relative space-y-3">
                {selectedAccount?.account_title && (
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[10px] font-semibold text-white/35">Account title</span>
                    <span className="truncate text-sm font-bold text-white/85">{selectedAccount.account_title}</span>
                  </div>
                )}
                {isFiat && selectedAccount?.account_number && (
                  <button
                    type="button"
                    onClick={() => copyToClipboard(selectedAccount.account_number!)}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-amber-300/[0.15] bg-black/20 px-4 py-3 text-left transition-colors hover:border-amber-300/30 hover:bg-black/30"
                  >
                    <span>
                      <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-white/30">Account number</span>
                      <span className="mt-1 block font-bp-mono text-lg font-black tracking-[0.04em] text-amber-300">{selectedAccount.account_number}</span>
                    </span>
                    <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border ${copied ? "border-emerald-300/25 bg-emerald-400/10 text-emerald-300" : "border-white/10 bg-white/[0.04] text-white/55"}`}>
                      {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </span>
                  </button>
                )}
                {isCrypto && selectedAccount?.network && <InfoRow label="Network" value={selectedAccount.network} />}
                {isCrypto && selectedAccount?.wallet_address && (
                  <CopyRow label="Wallet address" value={selectedAccount.wallet_address} mono copied={copied} onCopy={() => copyToClipboard(selectedAccount.wallet_address!)} />
                )}
              </div>

              {copied && (
                <div className="relative mt-3 text-center text-[10px] font-bold text-emerald-300">Payment details copied — تفصیل کاپی ہو گئی</div>
              )}
            </section>

            {/* Urdu guidance */}
            <section className="overflow-hidden rounded-[24px] border border-amber-300/[0.16] bg-amber-300/[0.045]">
              <div className="border-b border-amber-300/10 px-4 py-3">
                <p dir="rtl" lang="ur" className="text-right text-[14px] font-bold text-amber-300">رقم جمع کرنے کا طریقہ</p>
              </div>
              <div className="divide-y divide-white/[0.05] px-4">
                {[
                  ["01", `اوپر دیے گئے اکاؤنٹ پر پورے ${Number(finalAmount).toLocaleString()} روپے بھیجیں۔`],
                  ["02", "ادائیگی مکمل ہونے کے بعد واضح اسکرین شاٹ محفوظ کریں۔"],
                  ["03", "نیچے اسکرین شاٹ اپ لوڈ کریں اور تصدیق کے لیے جمع کروائیں۔"],
                ].map(([number, urdu]) => (
                  <div key={number} className="grid grid-cols-[28px_1fr] gap-3 py-3">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-amber-300 text-[9px] font-black text-[#211508]">{number}</span>
                    <p dir="rtl" lang="ur" className="text-right text-[13px] font-medium leading-7 text-white/85">{urdu}</p>
                  </div>
                ))}
              </div>
            </section>

            {selectedAccount?.instructions && (
              <p className="rounded-2xl border border-violet-500/20 px-4 py-3 text-[11px] leading-relaxed text-violet-300/80"
                style={{ background: "rgba(139,92,246,0.06)" }}>
                {selectedAccount.instructions}
              </p>
            )}

            {/* Screenshot upload */}
            <div className="space-y-2">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Payment screenshot</p>
                  <p dir="rtl" lang="ur" className="mt-1 text-left text-[12px] font-semibold text-white/60">ادائیگی کا اسکرین شاٹ</p>
                </div>
                <span className="rounded-full bg-white/[0.04] px-2.5 py-1 text-[9px] font-bold text-white/30">JPG / PNG</span>
              </div>
              <input ref={proofInputRef} type="file" accept="image/*" className="hidden" onChange={handleProofPick} />
              {proof ? (
                <div className="relative overflow-hidden rounded-[24px] border border-emerald-300/20 bg-emerald-400/[0.04]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={proof} alt="payment proof" className="max-h-52 w-full object-contain bg-black/30" />
                  <div className="absolute left-2 top-2 flex items-center gap-1.5 rounded-full bg-emerald-950/90 px-3 py-1.5 text-[10px] font-bold text-emerald-300">
                    <Check className="h-3.5 w-3.5" /> Proof attached
                  </div>
                  <button
                    onClick={() => { playClick(); proofInputRef.current?.click(); }}
                    className="absolute bottom-2 right-2 rounded-full bg-black/75 px-4 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-black/90"
                  >
                    Change
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => { playClick(); proofInputRef.current?.click(); }}
                  disabled={proofLoading}
                  className="group relative flex w-full items-center gap-4 overflow-hidden rounded-[24px] border border-dashed border-violet-300/25 bg-[linear-gradient(110deg,rgba(124,58,237,0.10),rgba(217,70,239,0.04))] p-4 text-left transition-all hover:border-amber-300/35 hover:bg-amber-300/[0.04] disabled:opacity-50"
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-violet-300/15 bg-violet-400/10 text-violet-200 transition-transform group-hover:-translate-y-0.5">
                    <ImagePlus className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-black text-white/80">{proofLoading ? "Processing screenshot…" : "Upload payment proof"}</span>
                    <span dir="rtl" lang="ur" className="mt-1 block text-left text-[12px] font-medium text-white/45">ادائیگی کا واضح اسکرین شاٹ اپ لوڈ کریں</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-white/25" />
                </button>
              )}
            </div>

            {error && (
              <div className="rounded-2xl border border-bp-lose/20 bg-bp-lose/8 px-4 py-2.5 text-xs font-semibold text-bp-lose"
                style={{ background: "rgba(255,93,115,0.07)" }}>
                <p>{error}</p>
                <p dir="rtl" lang="ur" className="mt-1 text-right text-[11px] font-medium text-white/55">براہ کرم ادائیگی کی رسید اور دی گئی معلومات دوبارہ چیک کریں۔</p>
              </div>
            )}

            <button
              disabled={!proof || loading}
              onClick={() => { playClick(); handleManualSubmit(); }}
              className={`${primaryModalButtonCls} flex items-center justify-between text-left`}
            >
              <span>
                <span className="block">{loading ? "Submitting…" : "Submit payment for approval"}</span>
                <span dir="rtl" lang="ur" className="mt-0.5 block text-left text-[11px] font-semibold tracking-normal text-white/60">ادائیگی تصدیق کے لیے جمع کروائیں</span>
              </span>
              <ArrowUpRight className="h-5 w-5" />
            </button>
          </div>
        )}

        {/* ── REDIRECT (auto — hosted checkout) ──────── */}
        {step === "redirect" && (
          <div className="space-y-4 py-2 text-center">
            <section className="relative overflow-hidden rounded-[28px] border border-violet-300/[0.15] bg-[linear-gradient(145deg,rgba(50,27,76,0.92),rgba(12,10,21,0.98)_65%)] px-5 py-6 shadow-[0_18px_45px_rgba(0,0,0,0.3)]">
              <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-fuchsia-500/16 blur-3xl" />
              <div className="relative mx-auto grid h-20 w-20 place-items-center rounded-[26px] border border-violet-300/20 bg-violet-400/10 text-violet-200 shadow-[0_0_34px_rgba(139,92,246,0.22)]">
                <ShieldCheck className="h-8 w-8" />
                <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-[#1c122b] bg-emerald-300 shadow-[0_0_12px_rgba(110,231,183,0.7)]" />
              </div>
              <div className="relative mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-300/15 bg-emerald-400/[0.06] px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.15em] text-emerald-300/75">
                Secure gateway ready
              </div>
              <h3 className="relative mt-3 text-lg font-black text-white">Finish your payment</h3>
              <p dir="rtl" lang="ur" className="relative mt-1 text-[14px] font-bold leading-7 text-white/70">محفوظ صفحے پر اپنی ادائیگی مکمل کریں</p>
              <div className="relative mx-auto mt-4 w-fit rounded-2xl border border-amber-300/15 bg-amber-300/[0.05] px-5 py-3">
                <p className="text-[9px] font-bold uppercase tracking-[0.17em] text-white/30">Amount to pay</p>
                <p className="mt-1 font-bp-mono text-2xl font-black text-amber-300">PKR {Number(finalAmount).toLocaleString()}</p>
              </div>
              <p className="relative mx-auto mt-4 max-w-sm text-xs leading-5 text-white/40">
                Complete the payment on {gatewayLabel}. Keep this window open so your balance can update automatically.
              </p>
              <p dir="rtl" lang="ur" className="relative mt-2 text-[12px] font-medium leading-6 text-white/55">یہ ونڈو کھلی رکھیں، تصدیق کے بعد بیلنس خود اپ ڈیٹ ہو جائے گا۔</p>
            </section>

            <button
              onClick={() => {
                playClick();
                if (redirectUrl) window.open(redirectUrl, "_blank", "noopener,noreferrer");
              }}
              className={`${primaryModalButtonCls} flex items-center justify-between text-left`}
            >
              <span>
                <span className="block">Open secure payment page</span>
                <span dir="rtl" lang="ur" className="mt-0.5 block text-left text-[11px] font-semibold tracking-normal text-white/60">محفوظ ادائیگی کا صفحہ کھولیں</span>
              </span>
              <ArrowUpRight className="h-5 w-5" />
            </button>

            <div className="flex items-center justify-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.025] py-2.5 text-[11px] text-white/40">
              <span className="h-2 w-2 rounded-full bg-violet-500 animate-pulse" />
              Waiting for confirmation · ادائیگی کی تصدیق کا انتظار ہے
            </div>
          </div>
        )}

        {/* ── WAITING ──────────────────────────────── */}
        {step === "waiting" && (
          <div className="space-y-4 py-2 text-center">
            {mode === "manual" ? (
              <section className="relative overflow-hidden rounded-[28px] border border-amber-300/[0.14] bg-[linear-gradient(145deg,rgba(48,28,67,0.9),rgba(12,10,20,0.98)_66%)] px-5 py-7">
                <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-fuchsia-500/14 blur-3xl" />
                <div className="relative mx-auto h-20 w-20">
                  <span className="absolute inset-0 animate-spin rounded-full border border-dashed border-amber-300/35 [animation-duration:8s]" />
                  <span className="absolute inset-2 grid place-items-center rounded-full border border-violet-300/15 bg-violet-400/10">
                    <Clock className="h-7 w-7 text-amber-300" />
                  </span>
                </div>
                <p className="relative mt-4 text-base font-black text-white">Deposit submitted</p>
                <p dir="rtl" lang="ur" className="relative mt-1 text-[14px] font-bold text-amber-200">آپ کی درخواست موصول ہو گئی ہے</p>
                <p className="relative mt-3 font-bp-mono text-2xl font-black text-white">PKR {Number(finalAmount).toLocaleString()}</p>
                <p className="relative mx-auto mt-3 max-w-sm text-xs leading-5 text-white/40">Your wallet will be credited after the payment proof is verified.</p>
                <p dir="rtl" lang="ur" className="relative mt-1 text-[12px] font-medium leading-6 text-white/55">تصدیق کے بعد رقم آپ کے والٹ میں شامل کر دی جائے گی۔</p>
                <div className="relative mx-auto mt-4 flex w-fit items-center justify-center gap-2 rounded-full border border-amber-300/10 bg-amber-300/[0.04] px-4 py-2 text-[10px] text-amber-100/55">
                  <span className="h-2 w-2 rounded-full bg-violet-500 animate-pulse" />
                  Waiting for approval · تصدیق جاری ہے
                </div>
              </section>
            ) : cryptoInfo ? (
              <section className="relative overflow-hidden rounded-[28px] border border-emerald-300/[0.14] bg-[linear-gradient(145deg,rgba(9,57,48,0.42),rgba(12,10,20,0.98)_62%)] p-5">
                <div className="mx-auto grid h-16 w-16 place-items-center rounded-[22px] border border-emerald-300/20 bg-emerald-400/[0.08] text-emerald-300">
                  <Radio className="h-7 w-7" />
                </div>
                <p className="mt-4 text-base font-black text-bp-text">Send crypto now</p>
                <p dir="rtl" lang="ur" className="mt-1 text-[13px] font-semibold text-white/60">اب کرپٹو رقم بھیجیں</p>
                <div className="rounded-[28px] border border-white/[0.07] p-5 text-left space-y-2.5"
                  style={{ background: "rgba(255,255,255,0.025)", marginTop: "16px" }}>
                  <InfoRow label="Network" value={cryptoInfo.network} />
                  <InfoRow label="Address" value={cryptoInfo.address} mono />
                  <InfoRow label="Amount" value={`PKR ${Number(finalAmount).toLocaleString()}`} />
                </div>
                <p className="mt-3 text-[11px] text-white/35">Monitoring the blockchain — your wallet credits automatically after confirmation.</p>
                <p dir="rtl" lang="ur" className="mt-1 text-[12px] font-medium leading-6 text-white/55">بلاک چین کی تصدیق کے بعد رقم خودکار طور پر والٹ میں شامل ہو جائے گی۔</p>
              </section>
            ) : (
              <section className="relative overflow-hidden rounded-[28px] border border-violet-300/[0.14] bg-[linear-gradient(145deg,rgba(46,25,70,0.9),rgba(12,10,20,0.98)_65%)] px-5 py-7">
                <div className="mx-auto grid h-20 w-20 place-items-center rounded-[26px] border border-violet-300/20 bg-violet-400/10 text-violet-200 shadow-[0_0_34px_rgba(139,92,246,0.22)]">
                  <Smartphone className="h-8 w-8 animate-pulse" />
                </div>
                <p className="mt-4 text-base font-black text-bp-text">Approve on your phone</p>
                <p dir="rtl" lang="ur" className="mt-1 text-[14px] font-bold text-white/65">اپنے فون پر ادائیگی منظور کریں</p>
                <p className="mt-3 text-sm text-white/45">
                  We sent a request to <span className="font-bold text-bp-text">{phone}</span>.<br />
                  Open your {gatewayLabel} app and approve it.
                </p>
                <p dir="rtl" lang="ur" className="mt-2 text-[12px] font-medium leading-6 text-white/55">اپنی {gatewayLabel} ایپ کھولیں اور درخواست منظور کریں۔</p>
                <div className="mx-auto mt-4 flex w-fit items-center justify-center gap-2 rounded-full border border-white/[0.06] bg-white/[0.025] px-4 py-2 text-[10px] text-white/40">
                  <span className="h-2 w-2 rounded-full bg-violet-500 animate-pulse" />
                  Waiting for approval · منظوری کا انتظار ہے
                </div>
              </section>
            )}
            <button onClick={() => { playClick(); handleClose(); }} className="text-xs text-white/35 hover:text-white/60 underline underline-offset-2 transition-colors">
              {mode === "manual" ? "Close — verification will continue · تصدیق جاری رہے گی" : "Cancel · منسوخ کریں"}
            </button>
          </div>
        )}

        {/* ── DONE ──────────────────────────────────── */}
        {step === "done" && (
          <div className="space-y-4 py-2 text-center">
            <section className="relative overflow-hidden rounded-[28px] border border-emerald-300/[0.18] bg-[linear-gradient(145deg,rgba(7,68,54,0.48),rgba(11,11,19,0.98)_63%)] px-5 py-7 shadow-[0_18px_45px_rgba(0,0,0,0.28)]">
              <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-emerald-400/14 blur-3xl" />
              <div className="relative mx-auto grid h-20 w-20 place-items-center rounded-full border border-emerald-300/25 bg-emerald-400/[0.09] shadow-[0_0_34px_rgba(94,234,212,0.2)]">
                <CheckCircle className="h-9 w-9 text-bp-win" />
              </div>
              <div className="relative mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-300/15 bg-emerald-400/[0.06] px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.15em] text-emerald-300/75">
                <BadgeCheck className="h-3.5 w-3.5" /> Payment verified
              </div>
              <h3 className="relative mt-3 text-lg font-black text-white">Deposit confirmed!</h3>
              <p dir="rtl" lang="ur" className="relative mt-1 text-[14px] font-bold text-emerald-200">آپ کی رقم کامیابی سے جمع ہو گئی ہے</p>
              <p className="relative mt-4 font-bp-mono text-3xl font-black text-white">PKR {Number(finalAmount).toLocaleString()}</p>
              <div className="relative mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[10px] text-white/35">
                <span>Added to your Nex11 wallet</span>
                <span dir="rtl" lang="ur">والٹ میں شامل کر دی گئی</span>
              </div>
            </section>
            <button
              onClick={() => { playClick(); handleClose(); }}
              className={`${primaryModalButtonCls} flex items-center justify-between text-left`}
            >
              <span>
                <span className="block">Done</span>
                <span dir="rtl" lang="ur" className="mt-0.5 block text-left text-[11px] font-semibold tracking-normal text-white/60">مکمل</span>
              </span>
              <Check className="h-5 w-5" />
            </button>
          </div>
        )}

        {/* ── FAILED ────────────────────────────────── */}
        {step === "failed" && (
          <div className="space-y-4 py-2 text-center">
            <section className="relative overflow-hidden rounded-[28px] border border-bp-lose/20 bg-[linear-gradient(145deg,rgba(92,22,45,0.34),rgba(12,10,20,0.98)_64%)] px-5 py-7">
              <div className="pointer-events-none absolute -right-12 -top-16 h-44 w-44 rounded-full bg-rose-500/13 blur-3xl" />
              <div className="relative mx-auto grid h-20 w-20 place-items-center rounded-[26px] border border-bp-lose/25 bg-bp-lose/10 shadow-[0_0_32px_rgba(255,93,115,0.18)]">
                <XCircle className="h-9 w-9 text-bp-lose" />
              </div>
              <h3 className="relative mt-4 text-lg font-black text-bp-text">Deposit not approved</h3>
              <p dir="rtl" lang="ur" className="relative mt-1 text-[14px] font-bold text-rose-200/80">آپ کی ادائیگی منظور نہیں ہو سکی</p>
              <p className="relative mx-auto mt-3 max-w-sm text-xs leading-5 text-white/40">
                {mode === "manual"
                  ? "Your deposit request was declined. Please contact support if you believe this is an error."
                  : "The payment was declined or timed out."}
              </p>
              <p dir="rtl" lang="ur" className="relative mt-2 text-[12px] font-medium leading-6 text-white/55">
                {mode === "manual" ? "اگر آپ سمجھتے ہیں کہ یہ غلطی ہے تو سپورٹ سے رابطہ کریں۔" : "ادائیگی مسترد ہو گئی یا مقررہ وقت ختم ہو گیا۔"}
              </p>
            </section>
            <button
              onClick={() => { playClick(); reset(); }}
              className={`${secondaryModalButtonCls} flex items-center justify-between text-left`}
            >
              <span>
                <span className="block">Try again</span>
                <span dir="rtl" lang="ur" className="mt-0.5 block text-left text-[11px] font-semibold text-white/45">دوبارہ کوشش کریں</span>
              </span>
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex justify-between items-center gap-2">
      <span className="text-[11px] text-white/40 shrink-0">{label}</span>
      <span className={`text-sm font-semibold truncate text-bp-text ${mono ? "font-mono text-xs" : ""}`}>{value}</span>
    </div>
  );
}

function CopyRow({ label, value, mono, copied, onCopy }: { label: string; value: string; mono?: boolean; copied: boolean; onCopy: () => void }) {
  return (
    <div className="flex justify-between items-center gap-2">
      <span className="text-[11px] text-white/40 shrink-0">{label}</span>
      <button onClick={onCopy} className="flex min-w-0 items-center gap-1.5 text-bp-text transition-colors hover:text-violet-500">
        <span className={`truncate text-sm font-semibold ${mono ? "font-mono text-xs" : ""}`}>{value}</span>
        {copied ? <Check className="h-3.5 w-3.5 shrink-0 text-bp-win" /> : <Copy className="h-3.5 w-3.5 shrink-0 opacity-60" />}
      </button>
    </div>
  );
}
