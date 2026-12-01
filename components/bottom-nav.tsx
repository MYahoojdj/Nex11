"use client";

import { usePathname, useRouter } from "next/navigation";
import { Home, Gift, Wallet, LogIn, Search, User, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { useFinanceDrawer } from "@/components/protected/finance-drawer-provider";
import { useAuthModal } from "@/components/auth/auth-modal-provider";
import { useQuery } from "@tanstack/react-query";
import { useAviatorOpen } from "@/lib/hooks/use-aviator-open";
import { DAILY_SPIN_STATUS_CACHE_MS, getDailySpinStatus } from "@/lib/daily-spin-status.client";

// Floating pill dock: detached from the screen edge, the active tab expands into
// a labelled pill, and the wallet action is a raised diamond in the middle.
export function BottomNav({ isLoggedIn = true, playerId }: { isLoggedIn?: boolean; playerId?: string }) {
  const aviatorOpen = useAviatorOpen();
  const pathname = usePathname();
  const router = useRouter();
  const { openFinance } = useFinanceDrawer();
  const { openAuth } = useAuthModal();
  const { data: spinStatus } = useQuery({
    queryKey: ["daily-spin-status", playerId],
    queryFn: () => getDailySpinStatus(playerId!),
    enabled: isLoggedIn && Boolean(playerId) && !aviatorOpen,
    staleTime: DAILY_SPIN_STATUS_CACHE_MS,
    gcTime: DAILY_SPIN_STATUS_CACHE_MS,
    refetchOnMount: false,
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  });

  // Protected destinations open the login modal (with a return path) when the
  // visitor is logged out, otherwise navigate normally.
  const go = (href: string) => {
    if (isLoggedIn) router.push(href);
    else openAuth("login", { next: href });
  };

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <nav
      className="pointer-events-none fixed bottom-0 left-1/2 z-30 w-full max-w-[600px] -translate-x-1/2 px-3"
      style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
    >
      <div className="pointer-events-auto relative mx-auto flex h-[62px] max-w-[560px] items-center justify-between rounded-[22px] border border-white/[0.07] bg-[#141419]/90 px-2 shadow-[0_14px_50px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-2xl">
        <DockItem label="Home" icon={Home} active={isActive("/")} onClick={() => router.push("/")} />
        <DockItem label="Games" icon={Search} active={false} onClick={() => window.dispatchEvent(new Event("bp:focus-games"))} />

        {/* Raised diamond — Deposit when logged in, Login when not */}
        <button
          type="button"
          onClick={() => (isLoggedIn ? openFinance("deposit") : openAuth("login"))}
          aria-label={isLoggedIn ? "Deposit" : "Login"}
          className="relative -mt-7 grid h-[54px] w-[54px] shrink-0 place-items-center rounded-full border-[4px] border-[#0c0d11] bg-gradient-to-b from-[#8b5cf6] to-[#6d28d9] text-white shadow-[0_8px_24px_rgba(124,58,237,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] transition-transform active:scale-95"
        >
          <span>
            {isLoggedIn ? <Wallet size={22} strokeWidth={2.4} /> : <LogIn size={22} strokeWidth={2.4} />}
          </span>
        </button>

        <DockItem label="Bonus" icon={Gift} active={isActive("/protected/offers")} badge={spinStatus?.available} onClick={() => go("/protected/offers")} />
        <DockItem label="Profile" icon={User} active={isActive("/protected/profile")} onClick={() => go("/protected/profile")} />
      </div>
    </nav>
  );
}

function DockItem({
  label,
  icon: Icon,
  active,
  onClick,
  badge = false,
}: {
  label: string;
  icon: LucideIcon;
  active: boolean;
  onClick: () => void;
  badge?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-11 items-center justify-center gap-1.5 rounded-full transition-all duration-200",
        active
          ? "bg-white/[0.08] px-3.5 text-white"
          : "w-11 text-white/40 hover:text-white/80",
      )}
    >
      <span className="relative"><Icon size={19} strokeWidth={active ? 2.2 : 1.8} />{badge && <i aria-label="Daily spin available" className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-[#141419] bg-amber-400" />}</span>
      {active && <span className="text-[11px] font-semibold">{label}</span>}
    </button>
  );
}
