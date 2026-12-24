import type { OrgTier } from "../types/storyboard";

export const COLORS = {
  bg: "#07090F",
  bgElevated: "#0E1320",
  bgGlass: "rgba(14, 19, 32, 0.72)",
  borderSubtle: "rgba(139, 92, 246, 0.22)",
  borderCyan: "rgba(34, 211, 238, 0.28)",
  textPrimary: "#F1F5F9",
  textSecondary: "#94A3B8",
  textMuted: "#64748B",
  violet: "#8B5CF6",
  violetGlow: "#A78BFA",
  cyan: "#22D3EE",
  cyanGlow: "#67E8F9",
  emerald: "#10B981",
  amber: "#F59E0B",
  crimson: "#EF4444",
} as const;

export const FONTS = {
  sans: "Inter, system-ui, -apple-system, sans-serif",
  mono: "JetBrains Mono, Consolas, ui-monospace, monospace",
} as const;

export const SHADOWS = {
  violetGlow: "0 0 24px rgba(139, 92, 246, 0.45), 0 0 64px rgba(139, 92, 246, 0.18)",
  cyanGlow: "0 0 24px rgba(34, 211, 238, 0.45), 0 0 64px rgba(34, 211, 238, 0.18)",
  emeraldGlow: "0 0 24px rgba(16, 185, 129, 0.45), 0 0 64px rgba(16, 185, 129, 0.18)",
  amberGlow: "0 0 24px rgba(245, 158, 11, 0.45), 0 0 64px rgba(245, 158, 11, 0.18)",
  crimsonGlow: "0 0 24px rgba(239, 68, 68, 0.45), 0 0 64px rgba(239, 68, 68, 0.18)",
  card: "0 20px 60px rgba(0, 0, 0, 0.6), inset 0 1px 0 rgba(255, 255, 255, 0.06)",
} as const;

export const SPRING_SNAPPY = { damping: 18, stiffness: 220, mass: 0.7 } as const;
export const SPRING_FLUID = { damping: 20, stiffness: 120, mass: 1 } as const;
export const SPRING_TENTACLE = { damping: 24, stiffness: 90, mass: 1.1 } as const;

export const TIER_COLORS: Record<OrgTier, string> = {
  L0: COLORS.violet,
  L1: COLORS.cyan,
  L2: COLORS.cyanGlow,
  L3: COLORS.emerald,
  WORKER: COLORS.emerald,
};
