import React from "react";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, FONTS, SHADOWS, SPRING_SNAPPY } from "../theme/tokens";

export interface CodeLine {
  widthPct: number;
  indent?: number;
  color?: string;
}

export interface CodeCardProps {
  title?: string;
  subtitle?: string;
  badge?: string;
  badgeColor?: string;
  lines?: CodeLine[];
  width?: number;
  height?: number;
  accentColor?: string;
  enterFrame?: number;
  style?: React.CSSProperties;
}

const DEFAULT_LINES: CodeLine[] = [
  { widthPct: 42, indent: 0, color: COLORS.violetGlow },
  { widthPct: 68, indent: 1, color: COLORS.cyan },
  { widthPct: 54, indent: 1, color: COLORS.textSecondary },
  { widthPct: 76, indent: 2, color: COLORS.emerald },
  { widthPct: 38, indent: 2, color: COLORS.violet },
  { widthPct: 62, indent: 1, color: COLORS.cyanGlow },
  { widthPct: 28, indent: 0, color: COLORS.textMuted },
];

export const CodeCard: React.FC<CodeCardProps> = ({
  title = "agent.ts",
  subtitle,
  badge,
  badgeColor = COLORS.emerald,
  lines = DEFAULT_LINES,
  width = 420,
  height,
  accentColor = COLORS.violet,
  enterFrame = 0,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const progress = spring({
    frame: Math.max(0, frame - enterFrame),
    fps,
    config: SPRING_SNAPPY,
  });

  const opacity = interpolate(progress, [0, 0.35, 1], [0, 0.85, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const translateY = interpolate(progress, [0, 1], [22, 0]);
  const scale = interpolate(progress, [0, 1], [0.96, 1]);

  return (
    <div
      style={{
        width,
        height,
        backgroundColor: COLORS.bgGlass,
        backdropFilter: "blur(12px)",
        borderRadius: 14,
        border: `1px solid ${COLORS.borderSubtle}`,
        boxShadow: `${SHADOWS.card}, 0 0 0 1px ${accentColor}1F`,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        opacity,
        transform: `translateY(${translateY.toFixed(2)}px) scale(${scale.toFixed(4)})`,
        boxSizing: "border-box",
        ...style,
      }}
    >
      {/* Top window bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 14px",
          borderBottom: `1px solid rgba(255, 255, 255, 0.06)`,
          background: `linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, transparent 100%)`,
          gap: 10,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            minWidth: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: "rgba(239, 68, 68, 0.65)",
              }}
            />
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: "rgba(245, 158, 11, 0.65)",
              }}
            />
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: "rgba(16, 185, 129, 0.65)",
              }}
            />
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 8,
              minWidth: 0,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 12,
                fontWeight: 600,
                color: COLORS.textPrimary,
                letterSpacing: "0.02em",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {title}
            </span>
            {subtitle && (
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 10,
                  color: COLORS.textMuted,
                  whiteSpace: "nowrap",
                }}
              >
                {subtitle}
              </span>
            )}
          </div>
        </div>

        {badge && (
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: badgeColor,
              backgroundColor: `${badgeColor}1C`,
              border: `1px solid ${badgeColor}55`,
              borderRadius: 999,
              padding: "3px 8px",
              whiteSpace: "nowrap",
              flexShrink: 0,
            }}
          >
            {badge}
          </span>
        )}
      </div>

      {/* Abstract syntax bars */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 10,
          padding: "18px 18px 20px",
          flex: 1,
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            bottom: 0,
            width: 2,
            background: `linear-gradient(180deg, ${accentColor}AA 0%, transparent 100%)`,
          }}
        />
        {lines.map((line, index) => {
          const lineProgress = spring({
            frame: Math.max(0, frame - enterFrame - index * 2),
            fps,
            config: SPRING_SNAPPY,
          });
          const clampedWidth = Math.min(100, Math.max(4, line.widthPct));
          const indentPx = (line.indent ?? 0) * 18;
          const barColor = line.color ?? accentColor;

          return (
            <div
              key={index}
              style={{
                display: "flex",
                alignItems: "center",
                paddingLeft: indentPx,
                opacity: interpolate(lineProgress, [0, 1], [0, 1]),
              }}
            >
              <div
                style={{
                  width: `${(clampedWidth * lineProgress).toFixed(2)}%`,
                  height: 7,
                  borderRadius: 999,
                  background: `linear-gradient(90deg, ${barColor}DD 0%, ${barColor}66 100%)`,
                  boxShadow: `0 0 10px ${barColor}33`,
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
