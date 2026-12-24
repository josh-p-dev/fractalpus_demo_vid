import React from "react";
import {
  interpolateColors,
  useCurrentFrame,
} from "remotion";
import { COLORS, FONTS, SHADOWS } from "../theme/tokens";

export interface ContextMeterProps {
  value: number;
  width?: number;
  height?: number;
  label?: string;
  showPercent?: boolean;
  glitchThreshold?: number;
  style?: React.CSSProperties;
}

const clamp = (n: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, n));

const withAlpha = (color: string, alpha: number): string => {
  const a = clamp(alpha, 0, 1);
  const trimmed = color.trim();
  const rgbMatch = trimmed.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*[\d.]+)?\s*\)$/i);
  if (rgbMatch) {
    return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${a})`;
  }
  const hex = trimmed.replace(/^#/, "");
  if (hex.length === 3) {
    const r = parseInt(hex[0] + hex[0], 16);
    const g = parseInt(hex[1] + hex[1], 16);
    const b = parseInt(hex[2] + hex[2], 16);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  if (hex.length === 6) {
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }
  return trimmed;
};

export const ContextMeter: React.FC<ContextMeterProps> = ({
  value,
  width = 480,
  height = 18,
  label,
  showPercent = true,
  glitchThreshold = 80,
  style,
}) => {
  const frame = useCurrentFrame();
  const clampedValue = clamp(value, 0, 100);

  const activeColor = interpolateColors(
    clampedValue,
    [0, 55, 80, 100],
    [COLORS.emerald, COLORS.emerald, COLORS.amber, COLORS.crimson]
  );

  const isGlitching = clampedValue >= glitchThreshold;
  const glitchIntensity = isGlitching
    ? clamp((clampedValue - glitchThreshold) / Math.max(1, 100 - glitchThreshold), 0.25, 1)
    : 0;

  const glitchWave = isGlitching ? Math.sin(frame * 1.9) : 0;
  const jitterX = isGlitching ? glitchWave * 3.5 * glitchIntensity : 0;
  const jitterY = isGlitching ? Math.sin(frame * 3.1) * 1.2 * glitchIntensity : 0;
  const barOpacity = isGlitching ? 0.88 + 0.12 * Math.sin(frame * 1.9) : 1;
  const tipPulse = 0.75 + 0.25 * Math.sin(frame * 0.22);

  const trackRadius = height / 2;
  const innerHeight = Math.max(4, height - 4);
  const fillWidthPct = clampedValue;

  const activeGlow =
    clampedValue >= 80
      ? SHADOWS.crimsonGlow
      : clampedValue >= 55
        ? SHADOWS.amberGlow
        : SHADOWS.emeraldGlow;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 8,
        width,
        transform: `translate(${jitterX.toFixed(2)}px, ${jitterY.toFixed(2)}px)`,
        ...style,
      }}
    >
      {(label || showPercent) && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontFamily: FONTS.mono,
            fontSize: 13,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
          }}
        >
          <span
            style={{
              color: label ? COLORS.textSecondary : "transparent",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            {label && (
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: "50%",
                  backgroundColor: activeColor,
                  boxShadow: `0 0 8px ${activeColor}`,
                  opacity: isGlitching ? barOpacity : 1,
                }}
              />
            )}
            {label ?? "."}
          </span>

          {showPercent && (
            <span
              style={{
                color: activeColor,
                fontWeight: 700,
                fontVariantNumeric: "tabular-nums",
                textShadow: `0 0 12px ${withAlpha(activeColor, 0.4)}`,
              }}
            >
              {Math.round(clampedValue)}%
            </span>
          )}
        </div>
      )}

      <div
        style={{
          position: "relative",
          width: "100%",
          height,
          borderRadius: trackRadius,
          backgroundColor: COLORS.bgGlass,
          backdropFilter: "blur(12px)",
          border: `1px solid ${isGlitching ? withAlpha(activeColor, 0.55) : COLORS.borderSubtle}`,
          boxShadow: isGlitching
            ? `${activeGlow}, inset 0 1px 2px rgba(0, 0, 0, 0.5)`
            : "inset 0 1px 3px rgba(0, 0, 0, 0.55)",
          padding: 2,
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "relative",
            width: `${fillWidthPct}%`,
            height: innerHeight,
            borderRadius: Math.max(2, trackRadius - 2),
            background: `linear-gradient(90deg, ${withAlpha(COLORS.emerald, 0.25)} 0%, ${withAlpha(activeColor, 0.85)} 65%, ${activeColor} 100%)`,
            opacity: barOpacity,
            boxShadow: clampedValue > 0 ? `0 0 14px ${withAlpha(activeColor, 0.55)}` : "none",
          }}
        >
          {clampedValue > 2 && (
            <div
              style={{
                position: "absolute",
                right: -2,
                top: -2,
                width: Math.max(8, innerHeight + 2),
                height: innerHeight + 4,
                borderRadius: "50%",
                background: `radial-gradient(circle, #FFFFFF 0%, ${activeColor} 45%, transparent 75%)`,
                opacity: tipPulse,
              }}
            />
          )}
        </div>

        {isGlitching && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              background: `linear-gradient(90deg, transparent ${clamp(
                50 + glitchWave * 30,
                0,
                85
              )}%, rgba(255,255,255,0.22) ${clamp(
                55 + glitchWave * 30,
                5,
                92
              )}%, transparent ${clamp(62 + glitchWave * 30, 12, 100)}%)`,
              opacity: 0.7 * glitchIntensity,
            }}
          />
        )}
      </div>
    </div>
  );
};
