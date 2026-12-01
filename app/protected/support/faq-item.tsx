"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";

export function FAQItem({ q, a, n }: { q: string; a: string; n?: number }) {
  const [open, setOpen] = useState(false);

  return (
    <div
      className={`group overflow-hidden rounded-[24px] border transition-colors duration-300 ${
        open
          ? "border-violet-300/25 bg-gradient-to-br from-violet-500/[0.12] to-[#15141d]"
          : "border-white/[0.06] bg-[#13131a] hover:border-white/[0.12]"
      }`}
    >
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 px-4 py-4 text-left"
      >
        {n !== undefined && (
          <span
            className={`font-bp-mono text-[11px] font-black tabular-nums transition-colors ${
              open ? "text-violet-200" : "text-white/25"
            }`}
          >
            {String(n).padStart(2, "0")}
          </span>
        )}
        <p className="flex-1 text-[14px] font-semibold leading-snug text-bp-text">{q}</p>
        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
            open
              ? "rotate-180 border-violet-300/30 bg-violet-500 text-white"
              : "border-white/10 bg-white/[0.04] text-white/50"
          }`}
        >
          {open ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </span>
      </button>

      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <p className="px-4 pb-5 pl-[3.1rem] pr-5 text-[13px] leading-[1.75] text-white/55">{a}</p>
        </div>
      </div>
    </div>
  );
}
