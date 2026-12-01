// ─── Shared theme tokens matching the game (Dice3D) aesthetic ────────────────
// Background:  #0c0d11  →  #17181f  (same surface treatment as the lobby)
// Accent:      #2b8cff  (brand primary CTA / highlights)
// Font:        JetBrains Mono for numbers, system-ui for labels
// Glass:       rgba(255,255,255,0.03) + border rgba(255,255,255,0.06)

export const T = {
    bg: "#0c0d11",
    bgMid: "#17181f",
    bgCard: "rgba(255,255,255,0.03)",
    border: "rgba(255,255,255,0.06)",
    borderHover: "rgba(43,140,255,0.35)",
    accent: "#2b8cff",
    accentDim: "rgba(43,140,255,0.15)",
    accentBorder: "rgba(43,140,255,0.4)",
    // Violet brand accent for lobby, profile and cashier surfaces.
    brand: "#8b5cf6",
    brandDim: "rgba(139,92,246,0.15)",
    brandBorder: "rgba(139,92,246,0.4)",
    win: "#5eead4",
    lose: "#ff5d73",
    textPrimary: "#f4f1ff",
    textSub: "rgba(255,255,255,0.45)",
    textMuted: "rgba(255,255,255,0.28)",
    monoFont: "'JetBrains Mono', 'Fira Code', monospace",
    uiFont: "Inter, system-ui, sans-serif",
    radius: {
        sm: 10,
        md: 14,
        lg: 18,
        xl: 22,
    },
} as const;

export function shade(hex: string, amount: number): string {
    const h = hex.replace("#", "");
    const num = parseInt(h, 16);
    const r = Math.max(0, Math.min(255, (num >> 16) + amount));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount));
    const b = Math.max(0, Math.min(255, (num & 0xff) + amount));
    return "#" + ((r << 16) | (g << 8) | b).toString(16).padStart(6, "0");
}
