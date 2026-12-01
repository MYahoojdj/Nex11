"use client";

import { SkyRiseGame } from "@/components/games/skyrise/sky-rise-game";

export function NexFlightGame({ initialBalance, userName }: { initialBalance?: number; userName?: string }) {
  return <SkyRiseGame initialBalance={initialBalance} userName={userName} variant="nexflight" />;
}
