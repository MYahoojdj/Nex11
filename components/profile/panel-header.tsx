"use client";

import { ArrowLeft } from "lucide-react";

interface PanelHeaderProps {
    title: string;
    onBack: () => void;
    subtitle?: string;
}

/**
 * Slide-over layer header: a floating "Back" pill on the left, a big title
 * underneath, and a soft brand glow bleeding in from the top-right corner.
 */
export function PanelHeader({ title, onBack, subtitle }: PanelHeaderProps) {
    return (
        <div className="sticky top-0 z-10 shrink-0 rounded-b-[32px] border-b border-white/[0.06] bg-[#0c0d11] px-[18px] pb-4 pt-[max(14px,env(safe-area-inset-top))] shadow-[0_18px_40px_rgba(0,0,0,0.35)]">
            <button
                onClick={onBack}
                aria-label="Back"
                className="inline-flex h-[34px] items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] py-0 pl-2.5 pr-3.5 text-xs font-bold text-bp-text transition hover:border-violet-500/40 hover:bg-violet-500/10"
            >
                <ArrowLeft size={14} />
                Back
            </button>
            <h2 className="mt-3.5 text-[28px] font-black leading-[1.05] tracking-[-0.8px] text-bp-text">
                {title}
            </h2>
            {subtitle && (
                <p className="mt-1.5 text-xs text-white/45">{subtitle}</p>
            )}
        </div>
    );
}
