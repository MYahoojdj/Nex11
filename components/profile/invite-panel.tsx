"use client";

import { useState } from "react";
import { Copy, Check, Users, ArrowRight } from "lucide-react";
import { PanelHeader } from "./panel-header";
import { T } from "./../theme";

interface InvitePanelProps {
    onBack: () => void;
    referralCode?: string;
    recentReferrals?: Array<{
        totalEarned: string;
        status: string;
        createdAt: string;
    }>;
}

export function InvitePanel({ onBack, referralCode, recentReferrals = [] }: InvitePanelProps) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        if (!referralCode) return;
        await navigator.clipboard.writeText(referralCode);
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
    };

    return (
        <div className="relative m-auto flex min-h-0 w-full max-w-[600px] flex-1 flex-col bg-[#0c0d11] font-bp-ui">
            <PanelHeader title="Invite Friends" subtitle="Earn every time a friend deposits and bets." onBack={onBack} />

            <div className="flex min-h-0 flex-1 flex-col gap-[22px] overflow-y-auto px-[18px] pb-7 pt-5">
                {/* Ticket */}
                <div className="relative drop-shadow-[0_20px_40px_rgba(0,0,0,0.32)]">
                    <div className="relative overflow-hidden rounded-[30px] border border-violet-300/[0.15] bg-[linear-gradient(135deg,rgba(22,16,40,0.98),rgba(8,7,15,0.99)_64%)]">
                        <div className="absolute -right-10 -top-10 size-40 rounded-full bg-violet-500/20 blur-[40px]" />
                        <div className="relative px-[22px] pb-6 pt-[22px] text-center">
                            <p className="text-[10px] font-bold uppercase tracking-[3px] text-white/50">
                                Earn per referral
                            </p>
                            <p className="mt-1.5 font-bp-mono text-[40px] font-black tracking-[-1px] text-white [text-shadow:0_0_30px_rgba(139,92,246,0.6)]">
                                Rs 600
                            </p>
                        </div>

                        {/* perforation */}
                        <div className="relative h-0">
                            <span className="absolute -left-4 -top-4 size-8 rounded-full bg-[#0c0d11]" />
                            <span className="absolute -right-4 -top-4 size-8 rounded-full bg-[#0c0d11]" />
                            <div className="mx-[22px] border-t-2 border-dashed border-white/20" />
                        </div>

                        <div className="relative px-[22px] pb-[22px] pt-5">
                            <p className="text-center text-[10px] font-bold uppercase tracking-[2.5px] text-white/45">
                                Your referral code
                            </p>
                            <p className="mt-2 break-all text-center font-bp-mono text-[26px] font-black tracking-[6px] text-bp-text">
                                {referralCode ?? "————————"}
                            </p>
                            <button
                                onClick={handleCopy}
                                disabled={!referralCode}
                                className={`mt-4 flex h-[46px] w-full items-center justify-center gap-2 rounded-full text-[13px] font-extrabold transition active:scale-[0.98] ${copied ? "bg-bp-win text-[#042f2e]" : "bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-[0_10px_26px_rgba(139,92,246,0.38)]"}`}
                            >
                                {copied ? <Check size={16} /> : <Copy size={16} />}
                                {copied ? "Copied" : "Copy code"}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Go to invite page */}
                <a
                    href="/protected/invite"
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "6px 6px 6px 20px",
                        borderRadius: 999,
                        background: "rgba(255,255,255,0.05)",
                        border: "1px solid rgba(255,255,255,0.1)",
                        textDecoration: "none",
                    }}
                >
                    <span style={{ fontSize: 13, fontWeight: 700, color: T.textPrimary }}>Open invite page</span>
                    <span
                        style={{
                            width: 38,
                            height: 38,
                            borderRadius: "50%",
                            background: T.brand,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        <ArrowRight size={16} color="#fff" />
                    </span>
                </a>

                {/* Recent referrals */}
                <div>
                    <p style={{ marginBottom: 12, padding: "0 4px", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: 2.5, color: T.textMuted }}>
                        Recent referrals
                    </p>

                    {recentReferrals.length === 0 ? (
                        <div
                            style={{
                                padding: "28px 16px",
                                borderRadius: 28,
                                border: "1px dashed rgba(255,255,255,0.12)",
                                textAlign: "center",
                                fontSize: 12,
                                color: T.textMuted,
                            }}
                        >
                            <div
                                style={{
                                    width: 46,
                                    height: 46,
                                    margin: "0 auto 10px",
                                    borderRadius: "50%",
                                    background: T.brandDim,
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                }}
                            >
                                <Users size={20} color={T.brand} />
                            </div>
                            No referrals yet. Share your code to start earning!
                        </div>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            {recentReferrals.map((item, i) => (
                                <div
                                    key={`${item.createdAt}-${i}`}
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        gap: 12,
                                        padding: "8px 18px 8px 8px",
                                        borderRadius: 999,
                                        background: T.bgMid,
                                        border: `1px solid ${T.border}`,
                                    }}
                                >
                                    <span
                                        style={{
                                            width: 38,
                                            height: 38,
                                            borderRadius: "50%",
                                            background: T.brandDim,
                                            color: T.brand,
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            fontFamily: T.monoFont,
                                            fontSize: 12,
                                            fontWeight: 900,
                                            flexShrink: 0,
                                        }}
                                    >
                                        {i + 1}
                                    </span>
                                    <div style={{ flex: 1 }}>
                                        <p style={{ fontSize: 12, fontWeight: 700, color: T.textPrimary }}>Referral #{i + 1}</p>
                                        <p style={{ marginTop: 1, fontSize: 10, color: T.textMuted }}>
                                            {new Date(item.createdAt).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <div style={{ textAlign: "right" }}>
                                        <p style={{ fontFamily: T.monoFont, fontSize: 12, fontWeight: 700, color: T.brand }}>
                                            PKR {Number(item.totalEarned).toLocaleString("en-PK")}
                                        </p>
                                        <p style={{ marginTop: 1, fontSize: 9, textTransform: "uppercase", letterSpacing: 1, color: T.textMuted }}>
                                            {item.status}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
