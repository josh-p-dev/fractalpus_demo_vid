import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "../theme/tokens";

export interface ObsidianCanvasProps {
  children?: React.ReactNode;
  accentColor?: string;
  gridOpacity?: number;
  style?: React.CSSProperties;
  showVignette?: boolean;
}

export const ObsidianCanvas: React.FC<ObsidianCanvasProps> = ({
  children,
  accentColor = COLORS.violet,
  gridOpacity = 0.16,
  style,
  showVignette = true,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = fps > 0 ? frame / fps : 0;

  // Deterministic drifting positions for bioluminescent radial glows.
  const primaryX = 28 + Math.sin(t * 0.35) * 10;
  const primaryY = 30 + Math.cos(t * 0.27) * 8;
  const secondaryX = 74 + Math.cos(t * 0.29 + 1.1) * 9;
  const secondaryY = 68 + Math.sin(t * 0.31 + 0.6) * 8;
  const pulse = 0.18 + (Math.sin(t * 0.8) * 0.5 + 0.5) * 0.06;

  const clampedGridOpacity = Math.max(0, Math.min(1, gridOpacity));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bg,
        overflow: "hidden",
        ...style,
      }}
    >
      {/* Primary drifting radial glow */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          opacity: pulse,
          backgroundImage: `radial-gradient(circle 720px at ${primaryX}% ${primaryY}%, ${accentColor} 0%, transparent 70%)`,
        }}
      />

      {/* Secondary cyan bioluminescent counterbalance glow */}
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          opacity: 0.12 + (Math.cos(t * 0.65) * 0.5 + 0.5) * 0.04,
          backgroundImage: `radial-gradient(circle 640px at ${secondaryX}% ${secondaryY}%, ${COLORS.cyan} 0%, transparent 72%)`,
        }}
      />

      {/* Fine architectural grid + dot matrix */}
      {clampedGridOpacity > 0 ? (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            opacity: clampedGridOpacity,
            backgroundImage: [
              `radial-gradient(circle, ${COLORS.textSecondary} 1px, transparent 1.2px)`,
              `linear-gradient(to right, ${COLORS.borderSubtle} 1px, transparent 1px)`,
              `linear-gradient(to bottom, ${COLORS.borderSubtle} 1px, transparent 1px)`,
            ].join(", "),
            backgroundSize: "48px 48px, 96px 96px, 96px 96px",
            backgroundPosition: "24px 24px, 0 0, 0 0",
          }}
        />
      ) : null}

      {/* Smooth edge vignette */}
      {showVignette ? (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            backgroundImage:
              "radial-gradient(ellipse 85% 80% at 50% 50%, transparent 42%, rgba(3, 5, 10, 0.82) 100%)",
          }}
        />
      ) : null}

      {/* Foreground content layer */}
      <AbsoluteFill
        style={{
          position: "relative",
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
