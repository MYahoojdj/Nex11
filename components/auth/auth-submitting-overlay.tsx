import { ShieldCheck } from "lucide-react";

export function AuthSubmittingOverlay({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div
      data-auth-loading
      className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0c0b14]/95 px-8 text-center backdrop-blur-xl"
      role="status"
      aria-live="polite"
    >
      <div className="relative grid h-24 w-24 place-items-center">
        <div className="absolute inset-0 rounded-full border border-violet-300/10 bg-violet-500/[0.06] shadow-[0_0_55px_rgba(139,92,246,.3)]" />
        <div className="absolute inset-1 animate-spin rounded-full border-[3px] border-transparent border-r-fuchsia-400 border-t-violet-400 [animation-duration:1.1s]" />
        <div className="grid h-14 w-14 place-items-center rounded-2xl border border-violet-300/20 bg-violet-500/15 text-sm font-black tracking-tight text-violet-100 shadow-[inset_0_1px_0_rgba(255,255,255,.15)]">
          N11
        </div>
      </div>

      <h2 className="mt-6 text-2xl font-black tracking-tight text-white">{title}</h2>
      <p className="mt-2 max-w-[280px] text-sm leading-6 text-white/45">{message}</p>

      <div className="mt-6 flex items-center gap-2 rounded-full border border-emerald-300/10 bg-emerald-300/[0.045] px-4 py-2 text-xs font-semibold text-emerald-200/70">
        <ShieldCheck className="h-4 w-4 text-emerald-300" />
        Secure Nex11 session
      </div>

      <div className="mt-5 flex gap-1.5" aria-hidden="true">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="h-1.5 w-1.5 animate-bounce rounded-full bg-violet-400"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
