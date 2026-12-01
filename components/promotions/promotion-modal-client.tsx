"use client";

import { useEffect, useState } from "react";
import type { PromotionData } from "./promotion-cards";
import { PromotionModalCard } from "./promotion-cards";
import { usePromoCta } from "@/lib/use-promo-cta";
import { Nex11Button } from "@/components/ui/nex11-button";

function shouldShow(promo: PromotionData): boolean {
  const freq = promo.show_frequency ?? "always";

  if (freq === "always") return true;

  if (freq === "once") {
    const key = `promo_seen_${promo.id}`;
    if (sessionStorage.getItem(key)) return false;
    sessionStorage.setItem(key, "1");
    return true;
  }

  if (freq === "daily") {
    const key = `promo_daily_${promo.id}`;
    const today = new Date().toDateString();
    if (localStorage.getItem(key) === today) return false;
    localStorage.setItem(key, today);
    return true;
  }

  return true;
}

export function LobbyPromotionModals({ modals }: { modals: PromotionData[] }) {
  const resolve = usePromoCta();
  const [visible, setVisible] = useState<PromotionData | null>(null);

  useEffect(() => {
    const eligible = modals.find(shouldShow);
    if (eligible) setVisible(eligible);
  }, [modals]);

  if (!visible) return null;

  const ctaClick = resolve(visible.cta_action);

  return (
    <div className="fixed inset-0 !-mt-4 z-50 flex items-center justify-center bg-[#05030b]/86 p-5 backdrop-blur-xl">
      <div className="relative w-full max-w-[420px]">
        <div className="pointer-events-none absolute -inset-4 rounded-[44px] bg-violet-600/16 blur-3xl" />
        <div className="relative">
          <PromotionModalCard promo={visible} onCtaClick={ctaClick} />
        </div>
        <Nex11Button
          onClick={() => setVisible(null)}
          variant="secondary"
          className="relative mx-auto mt-4 min-w-40"
        >
          Dismiss
        </Nex11Button>
      </div>
    </div>
  );
}
