"use client";

import { useEffect, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import { PaymentMethodLogo, paymentMethodLabel } from "@/components/payment-method-logo";
import { maskPaymentDestination } from "@/lib/payment-privacy";
import { PanelHeader } from "./panel-header";

interface Deposit {
  id: string;
  amount: string;
  currency: string;
  status: string;
  gateway?: string | null;
  account_label?: string | null;
  created_at: string;
}

interface Withdrawal {
  id: string;
  amount: string;
  currency: string;
  method: string;
  destination: string;
  status: string;
  rejection_reason?: string | null;
  created_at: string;
}

interface RecordsData {
  deposits: Deposit[];
  withdrawals: Withdrawal[];
}

function depositStatus(s: string): { label: string; tone: string } {
  switch (s) {
    case "confirmed": return { label: "Successful", tone: "text-bp-win" };
    case "pending":   return { label: "Pending approval", tone: "text-violet-500" };
    case "cancelled":
    case "failed":    return { label: "Declined", tone: "text-bp-lose" };
    default:          return { label: s, tone: "text-white/40" };
  }
}

function withdrawalStatus(s: string): { label: string; tone: string } {
  switch (s) {
    case "completed":  return { label: "Successful", tone: "text-bp-win" };
    case "pending":
    case "processing": return { label: "Pending", tone: "text-violet-500" };
    case "rejected":
    case "failed":     return { label: "Rejected", tone: "text-bp-lose" };
    default: return { label: "Paid", tone: "text-bp-win" };
  }
}

export function PaymentsHistoryPanel({
  kind,
  onBack,
}: {
  kind: "deposit" | "withdrawal";
  onBack: () => void;
}) {
  const [data, setData] = useState<RecordsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecords = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/wallet/records", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load");
      setData(await res.json());
    } catch {
      setError("Could not load history. Tap refresh to retry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRecords(); }, []);

  const isDeposit = kind === "deposit";
  const deposits = data?.deposits ?? [];
  const withdrawals = data?.withdrawals ?? [];
  const count = isDeposit ? deposits.length : withdrawals.length;

  return (
    <div className="relative m-auto flex min-h-0 w-full max-w-[600px] flex-1 flex-col bg-[#0c0d11] font-bp-ui">
      <PanelHeader title={isDeposit ? "Deposits" : "Withdrawals"} subtitle="History & status" onBack={onBack} />

      {/* Sub-header */}
      <div className="mx-4 mt-4 flex items-center justify-between rounded-full border border-white/[0.08] bg-white/[0.035] py-2 pl-[18px] pr-2">
        <span className="text-[11px] text-white/35">
          {loading ? "Loading…" : `${count} ${isDeposit ? "deposit" : "withdrawal"}${count === 1 ? "" : "s"}`}
        </span>
        <button
          onClick={fetchRecords}
          className="flex items-center gap-1.5 rounded-full bg-violet-500 px-3.5 py-2 text-[11px] font-extrabold text-white shadow-[0_6px_18px_rgba(139,92,246,0.4)] transition active:scale-95"
        >
          <RefreshCw size={12} className={loading ? "animate-spin" : ""} />
          Sync
        </button>
      </div>

      {/* List */}
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-4 pb-6 pt-4">
        {error ? (
          <EmptyState message={error} />
        ) : loading ? (
          <LoadingRows />
        ) : isDeposit ? (
          deposits.length === 0 ? (
            <EmptyState icon={<ShieldCheck size={34} strokeWidth={1.25} className="text-violet-500" />} message="Your deposit history will appear here." />
          ) : (
            deposits.map((d) => {
              const st = depositStatus(d.status);
              const gateway = d.gateway ?? "deposit";
              const method = d.gateway ? paymentMethodLabel(d.gateway) : "Deposit";
              return (
                <Row
                  key={d.id}
                  icon={<PaymentMethodLogo gateway={gateway} label={method} size={40} />}
                  title={method}
                  subtitle={d.account_label ?? undefined}
                  date={d.created_at}
                  amount={`+${d.currency} ${Number(d.amount).toLocaleString("en-PK")}`}
                  amountTone="text-bp-win"
                  statusLabel={st.label}
                  statusTone={st.tone}
                />
              );
            })
          )
        ) : withdrawals.length === 0 ? (
          <EmptyState icon={<ShieldCheck size={34} strokeWidth={1.25} className="text-violet-500" />} message="Your withdrawal history will appear here." />
        ) : (
          withdrawals.map((w) => {
            const st = withdrawalStatus(w.status);
            const method = paymentMethodLabel(w.method);
            return (
              <Row
                key={w.id}
                icon={<PaymentMethodLogo gateway={w.method} label={method} size={40} />}
                title={method}
                subtitle={maskPaymentDestination(w.destination)}
                date={w.created_at}
                amount={`-${w.currency} ${Number(w.amount).toLocaleString("en-PK")}`}
                amountTone="text-bp-text"
                statusLabel={st.label}
                statusTone={st.tone}
                note={w.status === "rejected" && w.rejection_reason ? w.rejection_reason : undefined}
              />
            );
          })
        )}
      </div>
    </div>
  );
}

function Row({
  icon, title, subtitle, date, amount, amountTone, statusLabel, statusTone, note,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  date: string;
  amount: string;
  amountTone: string;
  statusLabel: string;
  statusTone: string;
  note?: string;
}) {
  return (
    <div className="rounded-[26px] border border-white/[0.07] bg-[#17181f] p-[14px_16px]">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-white/[0.05] ring-1 ring-white/[0.08]">
            {icon}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-bp-text">{title}</p>
            {subtitle && (
              <p className="mt-0.5 max-w-[180px] truncate font-bp-mono text-[10px] text-white/30">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        <div className="shrink-0 text-right">
          <p className={`font-bp-mono text-[13px] font-bold ${amountTone}`}>{amount}</p>
          <p className={`mt-0.5 text-[9px] font-bold uppercase tracking-[0.3px] ${statusTone}`}>
            {statusLabel}
          </p>
        </div>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <span className="text-[9px] text-white/30">{formatDate(date)}</span>
      </div>
      {note && (
        <p className="mt-2 rounded-[10px] border border-bp-lose/20 bg-bp-lose/[0.08] px-2.5 py-[7px] text-[10px] text-bp-lose">
          {note}
        </p>
      )}
    </div>
  );
}

function EmptyState({ message, icon }: { message: string; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-start gap-2.5 px-4 pt-14 text-white/30">
      {icon}
      <p className="text-center text-xs">{message}</p>
    </div>
  );
}

function LoadingRows() {
  return (
    <>
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className={`h-16 rounded-[26px] border border-white/[0.07] bg-[#17181f] ${["opacity-100", "opacity-85", "opacity-70", "opacity-55", "opacity-40"][i]}`} />
      ))}
    </>
  );
}

function formatDate(iso: string) {
  const d = new Date(iso);
  return (
    d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" }) +
    " " +
    d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
  );
}
