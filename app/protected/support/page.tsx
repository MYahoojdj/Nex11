import { ArrowUpRight, Mail, MessageCircle, Phone, Search, Send } from "lucide-react";
import { ProtectedFinanceProvider } from "@/components/protected/finance-drawer-provider";
import { getSupportContacts } from "@/lib/actions/platform-settings";
import { supportChannelLink, type SupportChannel } from "@/lib/support-contacts";
import {
  MIN_DEPOSIT,
  MAX_DEPOSIT,
  MIN_WITHDRAWAL,
  MAX_WITHDRAWAL,
  MIN_BET,
  MAX_BET,
  WITHDRAW_MIN_TOTAL_DEPOSIT,
  fmtPkr,
} from "@/lib/finance-limits";
import { FAQItem } from "./faq-item";

/** Display order and look of each channel. Admins fill the values in under Settings. */
const CHANNELS: { key: SupportChannel; icon: typeof Mail; title: string }[] = [
  { key: "whatsapp", icon: MessageCircle, title: "WhatsApp" },
  { key: "telegram", icon: Send, title: "Telegram" },
  { key: "phone", icon: Phone, title: "Phone" },
  { key: "email", icon: Mail, title: "Email" },
];

/**
 * Every number here comes from lib/finance-limits so the answers can't drift
 * away from what the deposit, withdrawal and bet handlers actually enforce.
 */
const FAQ_ITEMS = [
  {
    q: "How do I deposit?",
    a: `Tap Deposit, pick JazzCash or Easypaisa, and choose an amount between PKR ${fmtPkr(MIN_DEPOSIT)} and PKR ${fmtPkr(MAX_DEPOSIT)}. You'll be taken to a secure payment page to finish the transfer, and your balance updates automatically once the payment clears. If you're asked to upload a payment screenshot instead, your wallet is credited after our team verifies it.`,
  },
  {
    q: "My deposit hasn't arrived — what should I do?",
    a: "Deposits normally credit within a few minutes of the payment clearing. If it's been longer, contact support with the amount and your transaction ID (TID) and we'll trace it. Please don't send a second payment for the same deposit.",
  },
  {
    q: "Why can't I withdraw yet?",
    a: `Withdrawals unlock once your deposits total PKR ${fmtPkr(WITHDRAW_MIN_TOTAL_DEPOSIT)} across the lifetime of your account. The Withdraw screen shows how much is left before they open up.`,
  },
  {
    q: "How do I withdraw my winnings?",
    a: `Tap Withdraw, choose JazzCash or Easypaisa, then enter your account number and the account holder's name exactly as it's registered on that wallet. A mismatched name is the most common reason a payout is rejected. Each request can be between PKR ${fmtPkr(MIN_WITHDRAWAL)} and PKR ${fmtPkr(MAX_WITHDRAWAL)}.`,
  },
  {
    q: "How long do withdrawals take?",
    a: "Payouts are sent automatically and usually land in your wallet within a few minutes. If a request needs a manual check it can take up to 24 hours. If a payout fails, the amount goes straight back to your balance.",
  },
  {
    q: "What are the betting limits?",
    a: `Every game takes bets from PKR ${fmtPkr(MIN_BET)} up to PKR ${fmtPkr(MAX_BET)} per round.`,
  },
  {
    q: "How are game results generated?",
    a: "Each round is generated from a server seed, a client seed and a round number. The seed's hash is recorded alongside the result at the moment the round is settled, so any round can be reproduced from our records afterwards. Send support a round ID if you'd like a result looked up.",
  },
  {
    q: "What games can I play?",
    a: "The Home screen lists everything that's live right now — Aviator, Mines, Dice 3D, Dragon Tower, Plinko, Keno, Limbo, Hi-Lo, Coin Flip, Andar Bahar, Dragon vs Tiger, Jhandi Munda, Colour Prediction and Nex Slots. New games are added regularly.",
  },
];

export default async function SupportPage() {
  const contacts = await getSupportContacts();
  // Only channels an admin has filled in are shown.
  const channels = CHANNELS.filter(({ key }) => contacts[key]).map((c) => ({
    ...c,
    ...supportChannelLink(c.key, contacts[c.key]),
  }));

  const FAQ_GROUPS = [
    { id: "faq-money", label: "Deposits & Withdrawals", items: FAQ_ITEMS.slice(0, 5), offset: 0 },
    { id: "faq-play", label: "Playing", items: FAQ_ITEMS.slice(5), offset: 5 },
  ];

  return (
    <ProtectedFinanceProvider>
    <div className="relative min-h-screen bg-[#0c0d11] font-bp-ui text-bp-text">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.22),transparent_70%)]" />
      <div className="relative mx-auto w-full max-w-[600px] pb-32">

        {/* ── Hero ── */}
        <div className="px-4 pb-2" style={{ paddingTop: "max(1.75rem, env(safe-area-inset-top))" }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-violet-400/30 bg-violet-400/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[2.5px] text-violet-400">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-violet-400" />
            Online 24/7
          </span>
          <h1 className="mt-4 text-[34px] font-black leading-[1.05] tracking-tight">
            How can we
            <br />
            <span className="bg-gradient-to-r from-violet-400 to-fuchsia-300 bg-clip-text text-transparent">help you?</span>
          </h1>

          <a
            href="#faq"
            className="mt-6 flex items-center gap-3 rounded-full border border-white/10 bg-white/[0.05] px-5 py-3.5 shadow-[0_10px_40px_rgba(139,92,246,0.12)] backdrop-blur transition-colors hover:border-violet-400/40"
          >
            <Search className="h-4 w-4 text-violet-400" />
            <span className="flex-1 text-[13px] text-white/40">Browse answers to common questions</span>
            <span className="rounded-full bg-violet-400 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-white">
              FAQ
            </span>
          </a>
        </div>

        <div className="space-y-9 px-4 pt-7">

          {/* ── Contact channels ── */}
          {channels.length > 0 && (
            <section>
              <p className="mb-3 px-1 text-[10px] font-bold uppercase tracking-[2.5px] text-white/40">
                Talk to a human
              </p>
              <div className="grid grid-cols-2 gap-3">
                {channels.map(({ key, icon: Icon, title, display, href }, i) => (
                  <a
                    key={key}
                    href={href}
                    // Chat apps open in a new tab; mailto: and tel: hand off to the device.
                    {...(href.startsWith("https://") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className={`group relative flex min-h-[148px] flex-col justify-between overflow-hidden rounded-[28px] border border-white/[0.07] p-4 transition-transform active:scale-[0.97] ${
                      i === 0 && channels.length % 2 === 1 ? "col-span-2" : ""
                    } bg-gradient-to-br from-violet-400/[0.14] via-[#15141d] to-[#101015]`}
                  >
                    <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-violet-400/25 blur-2xl transition-opacity group-hover:opacity-100" />
                    <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-400 shadow-[0_8px_24px_rgba(139,92,246,0.45)]">
                      <Icon className="h-5 w-5 text-white" />
                    </div>
                    <div className="relative min-w-0">
                      <p className="text-[15px] font-extrabold text-bp-text">{title}</p>
                      <p className="mt-0.5 truncate text-[11px] text-white/45">{display}</p>
                    </div>
                    <ArrowUpRight className="absolute right-4 top-4 h-4 w-4 text-white/30 transition-colors group-hover:text-violet-400" />
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* ── FAQ ── */}
          <section id="faq" className="scroll-mt-4">
            <div className="mb-4 flex items-end justify-between px-1">
              <h2 className="text-2xl font-black tracking-tight">FAQ</h2>
              <span className="text-[11px] text-white/35">{FAQ_ITEMS.length} answers</span>
            </div>

            <div className="mb-5 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {FAQ_GROUPS.map((g) => (
                <a
                  key={g.id}
                  href={`#${g.id}`}
                  className="shrink-0 rounded-full border border-violet-400/25 bg-violet-400/10 px-4 py-2 text-[11px] font-bold text-violet-400 transition-colors hover:bg-violet-400 hover:text-white"
                >
                  {g.label}
                </a>
              ))}
            </div>

            <div className="space-y-7">
              {FAQ_GROUPS.map((g) => (
                <div key={g.id} id={g.id} className="scroll-mt-4">
                  <p className="mb-3 px-1 text-[10px] font-bold uppercase tracking-[2.5px] text-white/35">
                    {g.label}
                  </p>
                  <div className="space-y-2.5">
                    {g.items.map((item, i) => (
                      <FAQItem key={item.q} q={item.q} a={item.a} n={g.offset + i + 1} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* ── Footer note ── */}
          <div className="mx-auto w-fit rounded-full border border-white/[0.06] bg-white/[0.03] px-4 py-2 text-center">
            <p className="text-[11px] text-white/35">
              Nex11{contacts.email && ` · ${contacts.email}`}
            </p>
          </div>

        </div>
      </div>
    </div>
    </ProtectedFinanceProvider>
  );
}
