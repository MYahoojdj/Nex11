import Image from "next/image";

export default function ProtectedLoading() {
  return (
    <div className="fixed inset-0 z-[100] grid min-h-[100dvh] place-items-center overflow-hidden bg-[#0c0d11] font-bp-ui text-bp-text">
      <div className="pointer-events-none absolute left-1/2 top-1/2 size-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-violet-300/[0.08]" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 size-[18rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.05]" />

      <div className="relative flex w-full max-w-xs flex-col items-center px-6">
        <div className="relative grid size-28 place-items-center">
          <span className="absolute inset-0 animate-[spin_3.8s_linear_infinite] rounded-full border border-violet-400/30 border-t-violet-300" />
          <span className="absolute inset-[9px] animate-[spin_2.4s_linear_infinite_reverse] rounded-full border border-white/10 border-r-fuchsia-400/70" />
          <span className="absolute inset-[22px] grid place-items-center rounded-full border border-white/[0.08] bg-[#17181f] shadow-[0_0_36px_rgba(139,92,246,0.16)]">
            <span className="size-2 rounded-full bg-violet-300 shadow-[0_0_14px_rgba(196,181,253,0.9)]" />
          </span>
        </div>

        <Image src="/brand/logo.svg" alt="Nex11" width={150} height={40} priority className="mt-7 h-10 w-auto" />
        <p className="mt-5 text-center font-bp-mono text-[10px] font-bold uppercase tracking-[0.32em] text-white/40">
          Preparing your table
        </p>

        <div className="mt-4 flex h-1.5 w-44 overflow-hidden rounded-full bg-white/[0.07]">
          <span className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-400 to-violet-300" />
        </div>
        <p className="mt-3 text-[11px] text-white/25">Secure session loading</p>
      </div>
    </div>
  );
}
