import React from "react";
import {
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONTS, SPRING_SNAPPY, TIER_COLORS } from "../theme/tokens";
import { type OrgTier } from "../types/storyboard";

export interface GlowingNodeProps {
  x: number;
  y: number;
  tier: OrgTier;
  label?: string;
  sublabel?: string;
  size?: number;
  color?: string;
  enterFrame?: number;
  pulse?: boolean;
  contextPct?: number;
  style?: React.CSSProperties;
}

export const GlowingNode: React.FC<GlowingNodeProps> = ({
  x,
  y,
  tier,
  label,
  sublabel,
  size = 72,
  color,
  enterFrame = 0,
  pulse = true,
  contextPct,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const accent = color ?? TIER_COLORS[tier];
  const localFrame = Math.max(0, frame - enterFrame);
  const entered = frame >= enterFrame;

  const entrance = entered
    ? spring({
        frame: localFrame,
        fps,
        config: SPRING_SNAPPY,
      })
    : 0;

  const scale = interpolate(entrance, [0, 1], [0.35, 1]);
  const opacity = interpolate(entrance, [0, 0.4, 1], [0, 0.85, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const pulsePeriod = Math.max(1, Math.round(fps * 2.2));
  const pulsePhase = (localFrame % pulsePeriod) / pulsePeriod;
  const pulseScale = interpolate(pulsePhase, [0, 1], [1, 1.85]);
  const pulseOpacity = entered
    ? interpolate(pulsePhase, [0, 0.2, 1], [0, 0.55, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  const hasContextRing = typeof contextPct === "number";
  const clampedPct = hasContextRing ? Math.max(0, Math.min(100, contextPct)) : 0;
  const ringColor = interpolateColors(
    clampedPct,
    [0, 55, 80, 100],
    [COLORS.emerald, COLORS.emerald, COLORS.amber, COLORS.crimson]
  );

  const ringStroke = Math.max(3, Math.round(size * 0.06));
  const ringRadius = size / 2 + Math.max(6, Math.round(size * 0.1));
  const ringSvgSize = (ringRadius + ringStroke) * 2;
  const ringCenter = ringSvgSize / 2;

  const badgeFontSize =
    tier === "WORKER"
      ? Math.max(8, Math.round(size * 0.145))
      : Math.max(11, Math.round(size * 0.26));

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%, -50%) scale(${scale})`,
        opacity,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        pointerEvents: "none",
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width: size,
          height: size,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {pulse && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: "50%",
              border: `2px solid ${accent}`,
              opacity: pulseOpacity,
              transform: `scale(${pulseScale})`,
              boxShadow: `0 0 18px ${accent}`,
            }}
          />
        )}

        {hasContextRing && (
          <svg
            width={ringSvgSize}
            height={ringSvgSize}
            viewBox={`0 0 ${ringSvgSize} ${ringSvgSize}`}
            style={{
              position: "absolute",
              left: "50%",
              top: "50%",
              transform: "translate(-50%, -50%) rotate(-90deg)",
              overflow: "visible",
            }}
          >
            <circle
              cx={ringCenter}
              cy={ringCenter}
              r={ringRadius}
              fill="none"
              stroke="rgba(148, 163, 184, 0.2)"
              strokeWidth={ringStroke}
            />
            <circle
              cx={ringCenter}
              cy={ringCenter}
              r={ringRadius}
              fill="none"
              stroke={ringColor}
              strokeWidth={ringStroke}
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={100}
              strokeDashoffset={100 - clampedPct}
              style={{
                filter: `drop-shadow(0 0 6px ${ringColor})`,
              }}
            />
          </svg>
        )}

        <div
          style={{
            position: "relative",
            width: size,
            height: size,
            borderRadius: "50%",
            background: `radial-gradient(circle at 32% 30%, ${accent}44 0%, ${COLORS.bgElevated} 68%, ${COLORS.bg} 100%)`,
            border: `2px solid ${accent}`,
            boxShadow: `0 0 24px ${accent}66, 0 0 48px ${accent}2E, inset 0 0 16px ${accent}33`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: badgeFontSize,
              fontWeight: 700,
              letterSpacing: tier === "WORKER" ? "0.01em" : "0.06em",
              color: COLORS.textPrimary,
              textShadow: `0 0 10px ${accent}`,
              lineHeight: 1,
              userSelect: "none",
            }}
          >
            {tier}
          </span>
        </div>
      </div>

      {(label || sublabel) && (
        <div
          style={{
            marginTop: hasContextRing ? 14 : 10,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            gap: 2,
            whiteSpace: "nowrap",
          }}
        >
          {label && (
            <span
              style={{
                fontFamily: FONTS.sans,
                fontSize: Math.max(13, Math.round(size * 0.22)),
                fontWeight: 600,
                color: COLORS.textPrimary,
                letterSpacing: "-0.01em",
                textShadow: "0 2px 10px rgba(7, 9, 15, 0.9)",
                lineHeight: 1.2,
              }}
            >
              {label}
            </span>
          )}
          {sublabel && (
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: Math.max(11, Math.round(size * 0.16)),
                fontWeight: 500,
                color: COLORS.textSecondary,
                textShadow: "0 2px 8px rgba(7, 9, 15, 0.9)",
                lineHeight: 1.2,
              }}
            >
              {sublabel}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
