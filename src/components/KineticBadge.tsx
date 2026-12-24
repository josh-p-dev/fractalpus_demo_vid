import React from "react";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONTS, SPRING_SNAPPY } from "../theme/tokens";

export interface KineticBadgeProps {
  text: string;
  color?: string;
  enterFrame?: number;
  exitFrame?: number;
  size?: "sm" | "md" | "lg";
  dot?: boolean;
  style?: React.CSSProperties;
}

const SIZE_STYLES: Record<
  NonNullable<KineticBadgeProps["size"]>,
  { fontSize: number; padding: string; dotSize: number; gap: number }
> = {
  sm: { fontSize: 11, padding: "5px 12px", dotSize: 6, gap: 7 },
  md: { fontSize: 13, padding: "7px 16px", dotSize: 7, gap: 8 },
  lg: { fontSize: 16, padding: "10px 22px", dotSize: 9, gap: 10 },
};

export const KineticBadge: React.FC<KineticBadgeProps> = ({
  text,
  color = COLORS.violetGlow,
  enterFrame = 0,
  exitFrame,
  size = "md",
  dot = true,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const enterProgress = spring({
    frame: Math.max(0, frame - enterFrame),
    fps,
    config: SPRING_SNAPPY,
  });

  const enterOpacity = interpolate(enterProgress, [0, 0.4, 1], [0, 0.9, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const enterScale = interpolate(enterProgress, [0, 1], [0.84, 1]);
  const enterY = interpolate(enterProgress, [0, 1], [10, 0]);

  let exitOpacity = 1;
  let exitScale = 1;
  if (typeof exitFrame === "number") {
    const exitProgress = interpolate(frame, [exitFrame, exitFrame + 12], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    exitOpacity = 1 - exitProgress;
    exitScale = interpolate(exitProgress, [0, 1], [1, 0.9]);
  }

  const finalOpacity = frame < enterFrame ? 0 : enterOpacity * exitOpacity;
  const finalScale = enterScale * exitScale;

  const pulse = 0.6 + 0.4 * Math.sin(frame * 0.18);
  const metrics = SIZE_STYLES[size];

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: metrics.gap,
        padding: metrics.padding,
        borderRadius: 999,
        backgroundColor: COLORS.bgGlass,
        backdropFilter: "blur(12px)",
        border: `1px solid ${color}88`,
        boxShadow: `0 0 18px ${color}33, inset 0 1px 0 rgba(255, 255, 255, 0.08)`,
        fontFamily: FONTS.mono,
        fontSize: metrics.fontSize,
        fontWeight: 700,
        letterSpacing: "0.14em",
        textTransform: "uppercase",
        color: COLORS.textPrimary,
        opacity: finalOpacity,
        transform: `translateY(${enterY.toFixed(2)}px) scale(${finalScale.toFixed(4)})`,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {dot && (
        <span
          style={{
            width: metrics.dotSize,
            height: metrics.dotSize,
            borderRadius: "50%",
            backgroundColor: color,
            opacity: pulse,
            boxShadow: `0 0 10px ${color}`,
            flexShrink: 0,
          }}
        />
      )}
      <span>{text}</span>
    </div>
  );
};
