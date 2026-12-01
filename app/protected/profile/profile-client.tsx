"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronRight,
  FileText,
  HelpCircle,
  KeyRound,
  LogOut,
  Search,
  User,
  Users,
  Copy,
  Check,
  Pencil,
  Heart,
  WalletCards,
} from "lucide-react";

import { T } from "@/components/theme";
import { RecordsPanel } from "@/components/profile/records-panel";
import { PaymentsHistoryPanel } from "@/components/profile/payments-history-panel";
import { ProfileEditPanel } from "@/components/profile/profile-edit-panel";
import { InvitePanel } from "@/components/profile/invite-panel";
import { PlayerSearchModal } from "@/components/profile/player-search-modal";
import { ProtectedFinanceProvider, useFinanceDrawer } from "@/components/protected/finance-drawer-provider";
import { FinanceDrawerTrigger } from "@/components/protected/finance-drawer-trigger";

type Panel = null | "records" | "profile" | "invite" | "deposits" | "withdrawals";

/** Health colour bands — the admin Users table uses the same thresholds. */
function healthColor(health: number) {
  return health > 20 ? T.win : T.lose;
}

function HealthBar({ health }: { health: number }) {
  const color = healthColor(health);

  return (
    <div className="flex items-center gap-3">
      <Heart size={13} color={color} fill={`${color}55`} className="shrink-0" />
      <span className="text-[11px] font-medium text-white/50">Health</span>
      <div
        role="progressbar"
        aria-label="Health"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={health}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.07]"
      >
        <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${health}%`, background: color }} />
      </div>
      <span className="text-[11px] font-semibold tabular-nums" style={{ color }}>{health}%</span>
    </div>
  );
}

function CopyBtn({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={async (e) => {
        e.stopPropagation();
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      }}
      aria-label="Copy"
      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-white/35 transition-colors hover:bg-white/[0.06] hover:text-white/80"
    >
      {copied ? <Check size={11} color="#5eead4" /> : <Copy size={11} />}
    </button>
  );
}

/** One row in a grouped settings-style list. */
function Row({
  icon,
  label,
  hint,
  badge,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  hint?: string;
  badge?: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="group flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.03] active:bg-white/[0.05]"
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] bg-white/[0.05] text-white/70">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-semibold text-white">{label}</span>
        {hint && <span className="mt-0.5 block truncate text-[11px] text-white/40">{hint}</span>}
      </span>
      {badge && <span className="rounded-full bg-amber-300/10 px-2 py-0.5 text-[10px] font-semibold text-amber-200">{badge}</span>}
      <ChevronRight size={16} className="shrink-0 text-white/25 transition group-hover:translate-x-0.5 group-hover:text-white/50" />
    </button>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <p className="mb-2 px-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">{title}</p>
      <div className="divide-y divide-white/[0.05] overflow-hidden rounded-2xl border border-white/[0.06] bg-[#131318]">{children}</div>
    </section>
  );
}

export interface ProfileClientProps {
  profile?: {
    id?: string;
    username?: string;
    display_name?: string;
    phone?: string;
    email?: string;
    avatar_url?: string;
    referral_code?: string;
    kyc_status?: string;
    health?: number;
    role?: string;
    created_at?: string;
  };
  wallet?: {
    balance: number;
    total_deposited: number;
    total_withdrawn: number;
    total_wagered: number;
    total_won: number;
    isLocked?: boolean;
    currency?: string;
  };
  betSummary?: { totalBets: number };
  referralSummary?: { referralCount: number; totalEarned: string };
  recentReferrals?: Array<{
    totalEarned: string;
    status: string;
    createdAt: string;
  }>;
  signOutAction: () => Promise<void>;
  defaultPanel?: "records" | "profile" | "invite";
}

/**
 * The header balance. The page's own `wallet` prop is only as fresh as the last
 * server render, so this follows the finance provider instead — it reloads the
 * wallet whenever a deposit or withdraw sheet closes and whenever a payout
 * settles — and falls back to the rendered value until that first load lands.
 * Must render inside <ProtectedFinanceProvider>.
 */
function LiveBalance({ fallback, fallbackCurrency }: { fallback: number; fallbackCurrency: string }) {
  const { balance, currency } = useFinanceDrawer();
  return (
    <>
      {balance === null ? fallbackCurrency : currency} {(balance ?? fallback).toLocaleString("en-PK")}
    </>
  );
}


export default function ProfileClient({
  profile,
  wallet,
  betSummary,
  referralSummary,
  recentReferrals = [],
  signOutAction,
  defaultPanel,
}: ProfileClientProps) {
  const router = useRouter();
  const [panel, setPanel] = useState<Panel>(defaultPanel ?? null);
  const [signingOut, setSigningOut] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const balance = wallet?.balance ?? 0;
  const currency = wallet?.currency ?? "PKR";
  const avatarLabel =
    profile?.display_name?.[0]?.toUpperCase() ??
    profile?.username?.[0]?.toUpperCase() ??
    "?";

  const handleSignOut = async () => {
    setSigningOut(true);
    await signOutAction();
  };

  const closePanel = () => setPanel(null);

  // Panels render inside the finance provider so the bottom nav (rendered by
  // the provider) stays visible, and inside a full-height shell so short panels
  // don't collapse to their content height.
  const panelNode =
    panel === "records" ? (
      <RecordsPanel onBack={closePanel} />
    ) : panel === "deposits" ? (
      <PaymentsHistoryPanel kind="deposit" onBack={closePanel} />
    ) : panel === "withdrawals" ? (
      <PaymentsHistoryPanel kind="withdrawal" onBack={closePanel} />
    ) : panel === "profile" ? (
      <ProfileEditPanel
        onBack={closePanel}
        profile={{
          id: profile?.id,
          username: profile?.username,
          display_name: profile?.display_name,
          phone: profile?.phone,
          email: profile?.email,
          avatar_url: profile?.avatar_url,
          created_at: profile?.created_at,
        }}
      />
    ) : panel === "invite" ? (
      <InvitePanel
        onBack={closePanel}
        referralCode={profile?.referral_code}
        recentReferrals={recentReferrals}
      />
    ) : null;

  if (panelNode) {
    return (
      <ProtectedFinanceProvider>
        {/* Pinned to the viewport so the panel never adds document height —
            in flow it could still push the page taller than the screen, which
            let the whole page scroll and dragged the action bar off the nav.
            z-30 keeps it under the bottom nav (z-50) and the finance sheets.
            The layer slides in from the right like a slide-over. */}
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 30,
            display: "flex",
            justifyContent: "center",
            paddingBottom: "calc(64px + env(safe-area-inset-bottom))",
            background: "rgba(2,5,12,0.7)",
          }}
        >
          <motion.div
            key={panel}
            initial={{ x: 48, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            style={{
              display: "flex",
              flexDirection: "column",
              width: "100%",
              maxWidth: 600,
              minHeight: 0,
              overflow: "hidden",
              background: T.bg,
              fontFamily: T.uiFont,
              boxShadow: "-24px 0 60px rgba(0,0,0,0.5)",
            }}
          >
            {panelNode}
          </motion.div>
        </div>
      </ProtectedFinanceProvider>
    );
  }

  const stats = [
    { label: "Total bets", value: (betSummary?.totalBets ?? 0).toLocaleString("en-PK") },
    { label: "Referrals", value: String(referralSummary?.referralCount ?? 0) },
    { label: "Earned", value: `Rs ${Number(referralSummary?.totalEarned ?? 0).toLocaleString("en-PK")}` },
  ];
  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString("en-PK", { month: "short", year: "numeric" })
    : null;

  return (
    <ProtectedFinanceProvider>
      <div
        className="relative flex min-h-[100dvh] flex-col bg-[#0c0d11] font-bp-ui text-bp-text"
        style={{ paddingBottom: "calc(96px + env(safe-area-inset-bottom))" }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_50%_0%,rgba(124,58,237,0.16),transparent_70%)]" />
        <div className="relative mx-auto w-full max-w-[600px] space-y-6 px-4 pt-6">
          {/* ── Identity ── */}
          <header className="flex items-center gap-3.5">
            <div className="relative shrink-0">
              <div className="rounded-full bg-gradient-to-b from-white/30 to-white/5 p-px">
                {profile?.avatar_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={profile.avatar_url} alt="avatar" className="h-14 w-14 rounded-full object-cover" />
                ) : (
                  <div className="grid h-14 w-14 place-items-center rounded-full bg-[#1b1a24] text-xl font-bold text-white/85">
                    {avatarLabel}
                  </div>
                )}
              </div>
              <span aria-label="Active" className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-[#0c0d11] bg-emerald-400" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[19px] font-bold leading-tight tracking-tight">
                {profile?.display_name || profile?.username || "—"}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-white/45">
                {profile?.username && (
                  <span className="flex items-center gap-1">@{profile.username}<CopyBtn value={profile.username} /></span>
                )}
                {profile?.id && (
                  <span className="flex items-center gap-1 font-bp-mono">ID {profile.id.slice(0, 8)}<CopyBtn value={profile.id} /></span>
                )}
              </div>
            </div>
            <button
              onClick={() => setPanel("profile")}
              aria-label="Edit profile"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/[0.08] text-white/60 transition hover:border-white/20 hover:text-white"
            >
              <Pencil size={14} />
            </button>
          </header>

          {/* ── Balance ── */}
          <section className="relative overflow-hidden rounded-[22px] border border-white/[0.07] bg-[radial-gradient(ellipse_at_100%_0%,rgba(124,58,237,0.28),transparent_60%),linear-gradient(160deg,#1a1724,#121218_70%)] p-5">
            <div aria-hidden className="absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent" />
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45"><WalletCards size={12} /> Available balance</p>
              {memberSince && <p className="text-[10px] text-white/35">Member since {memberSince}</p>}
            </div>
            <p className="mt-2 text-[32px] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-white">
              <LiveBalance fallback={balance} fallbackCurrency={currency} />
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <FinanceDrawerTrigger action="deposit" className="w-full">
                <span className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#7c3aed] text-[13px] font-semibold text-white shadow-[0_8px_24px_rgba(124,58,237,0.3),inset_0_1px_0_rgba(255,255,255,0.18)] transition active:scale-[0.98]">
                  <ArrowDownToLine size={15} /> Deposit
                </span>
              </FinanceDrawerTrigger>
              <FinanceDrawerTrigger action="withdraw" className="w-full">
                <span className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] text-[13px] font-semibold text-white/85 transition active:scale-[0.98]">
                  <ArrowUpFromLine size={15} /> Withdraw
                </span>
              </FinanceDrawerTrigger>
            </div>
            <div className="mt-4 border-t border-white/[0.06] pt-4">
              <HealthBar health={profile?.health ?? 50} />
            </div>
          </section>

          {/* ── Stats ── */}
          <section className="grid grid-cols-3 divide-x divide-white/[0.06] rounded-2xl border border-white/[0.06] bg-white/[0.02]">
            {stats.map((stat) => (
              <div key={stat.label} className="min-w-0 px-4 py-3">
                <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-white/40">{stat.label}</p>
                <p className="mt-1 truncate text-[16px] font-bold tabular-nums tracking-tight text-white">{stat.value}</p>
              </div>
            ))}
          </section>

          <Group title="Wallet">
            <Row icon={<FileText size={17} />} label="My records" hint="Bets, details and reports" onClick={() => setPanel("records")} />
            <Row icon={<ArrowDownToLine size={17} />} label="Deposits" hint="History and status" onClick={() => setPanel("deposits")} />
            <Row icon={<ArrowUpFromLine size={17} />} label="Withdrawals" hint="History and status" onClick={() => setPanel("withdrawals")} />
          </Group>

          <Group title="Community">
            <Row icon={<Users size={17} />} label="Invite friends" hint="Earn for every friend who plays" badge="Rs 600" onClick={() => setPanel("invite")} />
            <Row icon={<Search size={17} />} label="Search player" hint="By username or ID" onClick={() => setSearchOpen(true)} />
          </Group>

          <Group title="Account">
            <Row icon={<User size={17} />} label="Edit profile" hint="Photo and personal details" onClick={() => setPanel("profile")} />
            <Row icon={<KeyRound size={17} />} label="Password" hint="Change your password" onClick={() => router.push("/auth/update-password")} />
            <Row icon={<HelpCircle size={17} />} label="Help & support" hint="FAQ and contact" onClick={() => router.push("/protected/support#faq")} />
          </Group>

          <button
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-white/[0.06] text-[13px] font-semibold text-rose-300/90 transition hover:border-rose-300/25 hover:bg-rose-500/[0.05] disabled:opacity-60"
          >
            <LogOut size={15} /> {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </div>
      {searchOpen && <PlayerSearchModal onClose={() => setSearchOpen(false)} />}
    </ProtectedFinanceProvider>
  );
}
