import Link from "next/link";
import { ArrowRight, Crown, Sparkles } from "lucide-react";
import { ProtectedFinanceProvider } from "@/components/protected/finance-drawer-provider";
// import { FinanceDrawerTrigger } from "@/components/protected/finance-drawer-trigger";

const promos = [
  {
    tag: "Welcome Boost",
    title: "100% first deposit bonus",
    value: "Up to PKR 10,000",
    detail: "Fund your account for the first time and get an instant top-up to start stronger.",
    tone: "from-red-600/30 via-red-500/10 to-blue-400/15",
  },
  {
    tag: "Weekend Heat",
    title: "Reload on Friday night",
    value: "25% extra balance",
    detail: "Eligible reload players receive an extra boost during high-traffic weekend sessions.",
    tone: "from-blue-400/20 via-indigo-400/10 to-red-600/20",
  },
  {
    tag: "VIP Lane",
    title: "Private cashback tiers",
    value: "Up to 12% weekly",
    detail: "High-volume players unlock a more generous cashback ladder and faster support handling.",
    tone: "from-zinc-200/10 via-blue-500/10 to-sky-200/10",
  },
];

const tiers = [
  { name: "Gold", perk: "Priority promo access", target: "Casual grinders" },
  { name: "Platinum", perk: "Bigger weekly cashback", target: "Consistent players" },
  { name: "Diamond", perk: "VIP gifts and tailored boosts", target: "Top-volume accounts" },
];

const TERMS = [
  "Bonuses may have wagering or game eligibility requirements before withdrawal.",
  "Promotions can vary by account history, deposit method, and abuse checks.",
  "VIP qualification is reviewed automatically using activity and risk rules.",
];

export default function OffersPage() {
  return (
    <ProtectedFinanceProvider>
    <div className="relative min-h-screen bg-[#0c0d11] font-bp-ui text-bp-text">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.25),transparent_70%)]" />
      <div className="relative mx-auto w-full max-w-[600px] px-4 pb-32" style={{ paddingTop: "max(1.75rem, env(safe-area-inset-top))" }}>

        {/* ── Poster hero ── */}
        <header>
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[2.5px] text-violet-400">
            <Sparkles className="h-3 w-3" /> Promotions
          </span>
          <h1 className="mt-4 text-[38px] font-black leading-[1] tracking-tight">
            Hot rewards.
            <br />
            <span className="bg-gradient-to-r from-violet-400 to-fuchsia-300 bg-clip-text text-transparent">Cleaner offers.</span>
          </h1>
          <p className="mt-3 max-w-[28rem] text-[14px] leading-6 text-white/50">
            A clear home for weekly rewards, deposit boosts and player perks.
          </p>
          <Link
            href="/protected/invite"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-violet-400 px-5 py-3 text-[13px] font-bold text-white shadow-[0_10px_30px_rgba(139,92,246,0.45)] transition-transform active:scale-95"
          >
            Invite friends <ArrowRight className="h-4 w-4" />
          </Link>
        </header>

        {/* ── Timeline of poster cards ── */}
        <section className="relative mt-10">
          <div className="absolute bottom-6 left-[15px] top-4 w-px bg-gradient-to-b from-violet-400 via-violet-400/30 to-transparent" />
          <div className="space-y-6">
            {promos.map((promo, i) => (
              <div key={promo.title} className="relative pl-11">
                <span className="absolute left-0 top-5 flex h-[31px] w-[31px] items-center justify-center rounded-full border-2 border-violet-400 bg-bp-bg font-bp-mono text-[10px] font-black text-violet-400 shadow-[0_0_18px_rgba(139,92,246,0.6)]">
                  {i + 1}
                </span>
                <article className="relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[linear-gradient(145deg,rgba(139,92,246,.15),#17151e_46%,#111116)] p-6 shadow-[0_20px_50px_rgba(0,0,0,0.28)]">
                  <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet-400/25 blur-3xl" />
                  <span className="relative rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[2px] text-white/80">
                    {promo.tag}
                  </span>
                  <p className="relative mt-5 font-bp-mono text-[30px] font-black leading-none tracking-tight text-violet-400">
                    {promo.value}
                  </p>
                  <h2 className="relative mt-3 text-xl font-extrabold tracking-tight">{promo.title}</h2>
                  <p className="relative mt-2 text-[13px] leading-relaxed text-white/50">{promo.detail}</p>
                </article>
              </div>
            ))}
          </div>
        </section>

        {/* ── VIP ladder ── */}
        <section className="mt-12">
          <p className="mb-4 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[2.5px] text-white/40">
            <Crown className="h-3.5 w-3.5 text-violet-400" /> VIP tiers
          </p>
          <div className="flex snap-x gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {tiers.map((tier, index) => (
              <div
                key={tier.name}
                className="relative w-[200px] shrink-0 snap-start overflow-hidden rounded-[28px] border border-white/[0.07] bg-[#15151d] p-5"
                style={{ marginTop: `${(2 - index) * 14}px` }}
              >
                <span className="font-bp-mono text-[44px] font-black leading-none text-violet-400/25">0{index + 1}</span>
                <p className="mt-3 text-lg font-extrabold">{tier.name}</p>
                <p className="mt-0.5 text-[11px] text-white/40">{tier.target}</p>
                <p className="mt-4 rounded-2xl bg-violet-400/10 px-3 py-2 text-[12px] font-semibold text-violet-400">{tier.perk}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ── Terms ── */}
        <section className="mt-10 rounded-[32px] border border-dashed border-white/[0.12] p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">Before you claim</h2>
            <span className="rounded-full border border-violet-400/30 bg-violet-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[1.5px] text-violet-400">
              Updated
            </span>
          </div>
          <ol className="mt-4 space-y-3">
            {TERMS.map((t, i) => (
              <li key={t} className="flex gap-3 text-[13px] leading-relaxed text-white/50">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.06] font-bp-mono text-[10px] font-bold text-white/60">
                  {i + 1}
                </span>
                {t}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
    </ProtectedFinanceProvider>
  );
}
