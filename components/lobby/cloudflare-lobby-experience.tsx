"use client";

import dynamic from "next/dynamic";

// Keep the Worker response small by rendering the interactive lobby after the
// browser loads its JavaScript.
export const CloudflareLobbyExperience = dynamic(
  () => import("./lobby-experience").then((module) => module.LobbyExperience),
  {
    ssr: false,
    loading: () => (
      <main className="grid min-h-[100dvh] place-items-center bg-[#0c0d11] text-slate-200">
        <p role="status">Loading Nex11…</p>
      </main>
    ),
  },
);
