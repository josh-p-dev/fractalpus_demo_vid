import React from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  CodeCard,
  KineticBadge,
  ObsidianCanvas,
  SceneFade,
  type CodeLine,
} from "../components";
import {
  COLORS,
  FONTS,
  SHADOWS,
  SPRING_FLUID,
  SPRING_SNAPPY,
} from "../theme/tokens";
import { ACTS } from "../types/storyboard";

interface ActCardSpec {
  id: string;
  title: string;
  subtitle: string;
  accentColor: string;
  col: number;
  row: number;
  enterFrame: number;
  mergeFrame: number;
  lines: CodeLine[];
  curveBend: number;
}

const CARD_WIDTH = 440;
const CARD_HEIGHT = 190;
const COL_LEFTS = [260, 740, 1220] as const;
const ROW_TOPS = [200, 430] as const;

const CONVERGE_CENTER_X = 960;
const CONVERGE_CENTER_Y = 500;

const ACT_CARDS: ActCardSpec[] = [
  {
    id: "act1",
    title: "Act1_SingleChat.tsx",
    subtitle: "1500f · 25s",
    accentColor: COLORS.crimson,
    col: 0,
    row: 0,
    enterFrame: 12,
    mergeFrame: 95,
    curveBend: -120,
    lines: [
      { widthPct: 48, indent: 0, color: COLORS.crimson },
      { widthPct: 76, indent: 1, color: COLORS.textSecondary },
      { widthPct: 62, indent: 1, color: COLORS.amber },
      { widthPct: 84, indent: 2, color: COLORS.crimson },
      { widthPct: 38, indent: 1, color: COLORS.textMuted },
    ],
  },
  {
    id: "act2",
    title: "Act2_Topology.tsx",
    subtitle: "1800f · 30s",
    accentColor: COLORS.violet,
    col: 1,
    row: 0,
    enterFrame: 20,
    mergeFrame: 155,
    curveBend: -55,
    lines: [
      { widthPct: 52, indent: 0, color: COLORS.violetGlow },
      { widthPct: 70, indent: 1, color: COLORS.violet },
      { widthPct: 44, indent: 2, color: COLORS.cyan },
      { widthPct: 66, indent: 2, color: COLORS.violetGlow },
      { widthPct: 32, indent: 0, color: COLORS.textMuted },
    ],
  },
  {
    id: "act3",
    title: "Act3_DisjointMemory.tsx",
    subtitle: "1800f · 30s",
    accentColor: COLORS.cyan,
    col: 2,
    row: 0,
    enterFrame: 28,
    mergeFrame: 215,
    curveBend: 120,
    lines: [
      { widthPct: 40, indent: 0, color: COLORS.cyan },
      { widthPct: 82, indent: 1, color: COLORS.cyanGlow },
      { widthPct: 58, indent: 1, color: COLORS.textSecondary },
      { widthPct: 72, indent: 2, color: COLORS.emerald },
      { widthPct: 46, indent: 1, color: COLORS.cyan },
    ],
  },
  {
    id: "act4",
    title: "Act4_ShiftHandoff.tsx",
    subtitle: "1500f · 25s",
    accentColor: COLORS.cyanGlow,
    col: 0,
    row: 1,
    enterFrame: 36,
    mergeFrame: 275,
    curveBend: 115,
    lines: [
      { widthPct: 56, indent: 0, color: COLORS.cyanGlow },
      { widthPct: 64, indent: 1, color: COLORS.violetGlow },
      { widthPct: 78, indent: 1, color: COLORS.cyan },
      { widthPct: 42, indent: 2, color: COLORS.textSecondary },
      { widthPct: 30, indent: 0, color: COLORS.textMuted },
    ],
  },
  {
    id: "act5",
    title: "Act5_GearingRails.tsx",
    subtitle: "1500f · 25s",
    accentColor: COLORS.amber,
    col: 1,
    row: 1,
    enterFrame: 44,
    mergeFrame: 335,
    curveBend: 65,
    lines: [
      { widthPct: 44, indent: 0, color: COLORS.amber },
      { widthPct: 68, indent: 1, color: COLORS.textSecondary },
      { widthPct: 52, indent: 2, color: COLORS.emerald },
      { widthPct: 74, indent: 1, color: COLORS.amber },
      { widthPct: 36, indent: 0, color: COLORS.textMuted },
    ],
  },
  {
    id: "act6",
    title: "Act6_MetaPayoff.tsx",
    subtitle: "1200f · 20s",
    accentColor: COLORS.emerald,
    col: 2,
    row: 1,
    enterFrame: 52,
    mergeFrame: 395,
    curveBend: -115,
    lines: [
      { widthPct: 60, indent: 0, color: COLORS.emerald },
      { widthPct: 74, indent: 1, color: COLORS.cyanGlow },
      { widthPct: 50, indent: 2, color: COLORS.violetGlow },
      { widthPct: 86, indent: 1, color: COLORS.emerald },
      { widthPct: 40, indent: 0, color: COLORS.cyan },
    ],
  },
];

interface Point {
  x: number;
  y: number;
}

function quadBezierPoint(p0: Point, p1: Point, p2: Point, t: number): Point {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

function quadBezierTangent(p0: Point, p1: Point, p2: Point, t: number): Point {
  return {
    x: 2 * (1 - t) * (p1.x - p0.x) + 2 * t * (p2.x - p1.x),
    y: 2 * (1 - t) * (p1.y - p0.y) + 2 * t * (p2.y - p1.y),
  };
}

function getCardArcControl(start: Point, end: Point, bend: number): Point {
  const mx = (start.x + end.x) / 2;
  const my = (start.y + end.y) / 2;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy / len;
  const ny = dx / len;
  return {
    x: mx + nx * bend,
    y: my + ny * bend,
  };
}

const WAVEFORM_BAR_COUNT = 56;

const AudioSoundtrackCard: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const enterProgress = spring({
    frame: Math.max(0, frame - 60),
    fps,
    config: SPRING_SNAPPY,
  });

  const enterOpacity = interpolate(enterProgress, [0, 0.35, 1], [0, 0.85, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const enterY = interpolate(enterProgress, [0, 1], [24, 0]);
  const enterScale = interpolate(enterProgress, [0, 1], [0.96, 1]);

  const fadeOut = interpolate(frame, [480, 545], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });
  const cardScale = enterScale * interpolate(fadeOut, [0, 1], [1, 0.35]);
  const cardOpacity = enterOpacity * (1 - fadeOut);
  const shiftX = interpolate(fadeOut, [0, 1], [0, 250]);
  const shiftY = interpolate(fadeOut, [0, 1], [0, -263]);

  const barSpacing = 852 / WAVEFORM_BAR_COUNT;
  const barWidth = 7.5;
  const midY = 55;

  return (
    <div
      style={{
        position: "absolute",
        left: 260,
        top: 668,
        width: 900,
        height: 190,
        backgroundColor: COLORS.bgGlass,
        backdropFilter: "blur(12px)",
        borderRadius: 14,
        border: `1px solid ${COLORS.borderCyan}`,
        boxShadow: `${SHADOWS.card}, 0 0 28px rgba(34, 211, 238, 0.12)`,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        boxSizing: "border-box",
        opacity: cardOpacity,
        transform: `translate(${shiftX.toFixed(2)}px, ${(enterY + shiftY).toFixed(2)}px) scale(${cardScale.toFixed(4)})`,
        transformOrigin: "center center",
      }}
    >
      {/* Top window bar */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "10px 16px",
          borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
          background:
            "linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, transparent 100%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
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
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 12,
              fontWeight: 700,
              color: COLORS.textPrimary,
              letterSpacing: "0.02em",
            }}
          >
            synth_soundtrack.py
          </span>
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 10,
              color: COLORS.textMuted,
            }}
          >
            155s · 48kHz
          </span>
        </div>

        <span
          style={{
            fontFamily: FONTS.mono,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: COLORS.emerald,
            backgroundColor: "rgba(16, 185, 129, 0.14)",
            border: "1px solid rgba(16, 185, 129, 0.42)",
            borderRadius: 999,
            padding: "3px 9px",
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <span
            style={{
              width: 5,
              height: 5,
              borderRadius: "50%",
              backgroundColor: COLORS.emerald,
              opacity: 0.6 + 0.4 * Math.sin(frame * 0.2),
            }}
          />
          ACTIVE
        </span>
      </div>

      {/* Waveform SVG */}
      <div
        style={{
          flex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "8px 24px 12px",
        }}
      >
        <svg
          width="852"
          height="110"
          viewBox="0 0 852 110"
          style={{ overflow: "visible" }}
        >
          <defs>
            <linearGradient id="waveGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#22D3EE" />
              <stop offset="35%" stopColor="#67E8F9" />
              <stop offset="70%" stopColor="#8B5CF6" />
              <stop offset="100%" stopColor="#A78BFA" />
            </linearGradient>
            <filter id="waveGlow" x="-10%" y="-30%" width="120%" height="160%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle baseline */}
          <line
            x1="0"
            y1={midY}
            x2="852"
            y2={midY}
            stroke="rgba(148, 163, 184, 0.2)"
            strokeWidth="1"
          />

          <g filter="url(#waveGlow)">
            {Array.from({ length: WAVEFORM_BAR_COUNT }).map((_, i) => {
              const norm = i / (WAVEFORM_BAR_COUNT - 1);
              const envelope = Math.sin(norm * Math.PI);
              const w1 = Math.sin(frame * 0.14 + i * 0.37);
              const w2 = Math.sin(frame * 0.08 - i * 0.21 + 1.4);
              const w3 = Math.cos(frame * 0.19 + i * 0.53);
              const amp =
                (0.28 + 0.72 * Math.pow(envelope, 0.75)) *
                (0.45 + 0.3 * Math.abs(w1) + 0.15 * Math.abs(w2) + 0.1 * Math.abs(w3));
              const barH = Math.max(8, Math.min(92, amp * 92));
              const x = i * barSpacing + (barSpacing - barWidth) / 2;
              const y = midY - barH / 2;

              return (
                <rect
                  key={i}
                  x={x.toFixed(2)}
                  y={y.toFixed(2)}
                  width={barWidth}
                  height={barH.toFixed(2)}
                  rx={barWidth / 2}
                  ry={barWidth / 2}
                  fill="url(#waveGrad)"
                  opacity={0.78 + 0.22 * amp}
                />
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
};

const BuildTelemetryCard: React.FC<{ frame: number; fps: number }> = ({
  frame,
  fps,
}) => {
  const enterProgress = spring({
    frame: Math.max(0, frame - 68),
    fps,
    config: SPRING_SNAPPY,
  });

  const enterOpacity = interpolate(enterProgress, [0, 0.35, 1], [0, 0.85, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const enterY = interpolate(enterProgress, [0, 1], [24, 0]);
  const enterScale = interpolate(enterProgress, [0, 1], [0.96, 1]);

  const fadeOut = interpolate(frame, [480, 545], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });
  const cardScale = enterScale * interpolate(fadeOut, [0, 1], [1, 0.35]);
  const cardOpacity = enterOpacity * (1 - fadeOut);
  const shiftX = interpolate(fadeOut, [0, 1], [0, -468]);
  const shiftY = interpolate(fadeOut, [0, 1], [0, -263]);

  const mergedCount = ACT_CARDS.filter((c) => frame >= c.mergeFrame).length;
  const renderPct = interpolate(frame, [55, 435], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const renderDone = frame >= 435;
  const doneFlash = renderDone
    ? interpolate(frame, [435, 450, 470], [0, 1, 0.45], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 0;

  return (
    <div
      style={{
        position: "absolute",
        left: 1196,
        top: 668,
        width: 464,
        height: 190,
        backgroundColor: COLORS.bgGlass,
        backdropFilter: "blur(12px)",
        borderRadius: 14,
        border: renderDone
          ? "1px solid rgba(16, 185, 129, 0.55)"
          : `1px solid ${COLORS.borderSubtle}`,
        boxShadow: renderDone
          ? `${SHADOWS.card}, 0 0 ${(22 + doneFlash * 24).toFixed(1)}px rgba(16, 185, 129, ${(0.22 + doneFlash * 0.35).toFixed(2)})`
          : SHADOWS.card,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "18px 22px 20px",
        boxSizing: "border-box",
        opacity: cardOpacity,
        transform: `translate(${shiftX.toFixed(2)}px, ${(enterY + shiftY).toFixed(2)}px) scale(${cardScale.toFixed(4)})`,
        transformOrigin: "center center",
      }}
    >
      {/* Top: PRs merged telemetry */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: "0.1em",
              color: mergedCount === 6 ? COLORS.emerald : COLORS.textPrimary,
              textShadow:
                mergedCount === 6
                  ? "0 0 14px rgba(16, 185, 129, 0.55)"
                  : "none",
            }}
          >
            6 PRs MERGED
          </span>
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 15,
              fontWeight: 700,
              color: mergedCount === 6 ? COLORS.emerald : COLORS.cyanGlow,
            }}
          >
            {mergedCount}/6
          </span>
        </div>

        {/* 6 indicator dots */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {ACT_CARDS.map((card) => {
            const isMerged = frame >= card.mergeFrame;
            const popT = isMerged
              ? spring({
                  frame: Math.max(0, frame - card.mergeFrame),
                  fps,
                  config: SPRING_SNAPPY,
                })
              : 0;
            const dotScale = isMerged
              ? interpolate(popT, [0, 0.6, 1], [0.6, 1.35, 1])
              : 1;
            return (
              <div
                key={card.id}
                style={{
                  flex: 1,
                  height: 8,
                  borderRadius: 999,
                  backgroundColor: isMerged
                    ? COLORS.emerald
                    : "rgba(100, 116, 139, 0.25)",
                  boxShadow: isMerged
                    ? "0 0 12px rgba(16, 185, 129, 0.65)"
                    : "none",
                  transform: `scale(${dotScale.toFixed(3)})`,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Subtle hairline */}
      <div
        style={{
          height: 1,
          backgroundColor: "rgba(255, 255, 255, 0.06)",
          width: "100%",
        }}
      />

      {/* Bottom: FFmpeg render progress */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 12,
              fontWeight: 600,
              letterSpacing: "0.06em",
              color: COLORS.textSecondary,
            }}
          >
            FFmpeg 1080p60
          </span>

          {renderDone ? (
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 10,
                fontWeight: 700,
                letterSpacing: "0.08em",
                color: COLORS.emerald,
                backgroundColor: "rgba(16, 185, 129, 0.16)",
                border: "1px solid rgba(16, 185, 129, 0.55)",
                borderRadius: 999,
                padding: "3px 9px",
                boxShadow: "0 0 12px rgba(16, 185, 129, 0.35)",
              }}
            >
              ✓ DONE
            </span>
          ) : (
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 13,
                fontWeight: 700,
                color: COLORS.cyanGlow,
              }}
            >
              {Math.round(renderPct)}%
            </span>
          )}
        </div>

        <div
          style={{
            width: "100%",
            height: 10,
            borderRadius: 999,
            backgroundColor: "rgba(15, 23, 42, 0.85)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            overflow: "hidden",
            position: "relative",
          }}
        >
          <div
            style={{
              height: "100%",
              width: `${renderPct.toFixed(2)}%`,
              borderRadius: 999,
              background: renderDone
                ? "linear-gradient(90deg, #22D3EE 0%, #8B5CF6 50%, #10B981 100%)"
                : "linear-gradient(90deg, #22D3EE 0%, #67E8F9 52%, #8B5CF6 100%)",
              boxShadow: renderDone
                ? "0 0 18px rgba(16, 185, 129, 0.7)"
                : "0 0 14px rgba(34, 211, 238, 0.55)",
            }}
          />
        </div>
      </div>
    </div>
  );
};

interface TentacleSpec {
  id: string;
  side: -1 | 1;
  index: number;
  basePath: (sway: number) => string;
  isCyan: boolean;
  nodes: Array<{ t: number; x: number; y: number; r: number }>;
  dashLen: number;
}

const TENTACLE_SPECS: TentacleSpec[] = [
  // Pair 0 (upper outer sweeping)
  ...([-1, 1] as const).map((side, k) => ({
    id: `t-0-${k}`,
    side,
    index: 0,
    isCyan: true,
    dashLen: 340,
    basePath: (s: number) =>
      `M ${side * 46} -6 C ${side * 108} ${-18 + s * 6}, ${side * 170} ${12 + s * 10}, ${side * 228} ${-24 + s * 14}`,
    nodes: [
      { t: 0.35, x: side * 124, y: -2, r: 3.2 },
      { t: 0.68, x: side * 182, y: -4, r: 2.8 },
      { t: 1.0, x: side * 228, y: -24, r: 3.6 },
    ],
  })),
  // Pair 1 (mid wide graceful arch)
  ...([-1, 1] as const).map((side, k) => ({
    id: `t-1-${k}`,
    side,
    index: 1,
    isCyan: false,
    dashLen: 360,
    basePath: (s: number) =>
      `M ${side * 44} 16 C ${side * 104} ${32 + s * 8}, ${side * 168} ${84 + s * 11}, ${side * 212} ${46 + s * 15}`,
    nodes: [
      { t: 0.32, x: side * 112, y: 40, r: 3.4 },
      { t: 0.66, x: side * 168, y: 60, r: 3.0 },
      { t: 1.0, x: side * 212, y: 46, r: 3.8 },
    ],
  })),
  // Pair 2 (lower sweeping outward)
  ...([-1, 1] as const).map((side, k) => ({
    id: `t-2-${k}`,
    side,
    index: 2,
    isCyan: true,
    dashLen: 340,
    basePath: (s: number) =>
      `M ${side * 34} 34 C ${side * 76} ${86 + s * 7}, ${side * 124} ${146 + s * 10}, ${side * 162} ${128 + s * 14}`,
    nodes: [
      { t: 0.34, x: side * 82, y: 86, r: 3.2 },
      { t: 0.68, x: side * 124, y: 124, r: 2.8 },
      { t: 1.0, x: side * 162, y: 128, r: 3.4 },
    ],
  })),
  // Pair 3 (inner descending tendrils)
  ...([-1, 1] as const).map((side, k) => ({
    id: `t-3-${k}`,
    side,
    index: 3,
    isCyan: false,
    dashLen: 300,
    basePath: (s: number) =>
      `M ${side * 18} 44 C ${side * 36} ${102 + s * 6}, ${side * 58} ${156 + s * 9}, ${side * 90} ${174 + s * 12}`,
    nodes: [
      { t: 0.36, x: side * 38, y: 98, r: 2.8 },
      { t: 0.72, x: side * 62, y: 146, r: 2.6 },
      { t: 1.0, x: side * 90, y: 174, r: 3.2 },
    ],
  })),
];

const ORBIT_PARTICLES = Array.from({ length: 18 }).map((_, i) => ({
  angleOffset: (i / 18) * Math.PI * 2,
  radiusX: 175 + (i % 3) * 44,
  radiusY: 132 + ((i + 1) % 3) * 32,
  speed: 0.009 + (i % 4) * 0.003,
  size: 1.8 + (i % 3) * 0.9,
  isCyan: i % 2 === 0,
  phase: i * 1.37,
}));

const FractalpusEmblem: React.FC<{
  frame: number;
  fps: number;
  centerY: number;
  emblemScale: number;
}> = ({ frame, fps, centerY, emblemScale }) => {
  const matProgress = spring({
    frame: Math.max(0, frame - 565),
    fps,
    config: SPRING_FLUID,
  });

  const opacity = interpolate(frame, [565, 595], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const strokeReveal = interpolate(frame, [565, 660], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const scale = interpolate(matProgress, [0, 1], [0.15, 1]) * emblemScale;
  const breath = 0.5 + 0.5 * Math.sin(frame * 0.045);

  if (frame < 562) return null;

  return (
    <div
      style={{
        position: "absolute",
        left: 960 - 260,
        top: centerY - 230,
        width: 520,
        height: 460,
        opacity,
        transform: `scale(${scale.toFixed(4)})`,
        transformOrigin: "center center",
        pointerEvents: "none",
      }}
    >
      <svg
        width="520"
        height="460"
        viewBox="-260 -230 520 460"
        style={{ overflow: "visible" }}
      >
        <defs>
          <radialGradient id="mantleFill" cx="50%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#1E2942" />
            <stop offset="55%" stopColor="#0E1320" />
            <stop offset="100%" stopColor="#07090F" />
          </radialGradient>
          <linearGradient id="mantleRim" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="55%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
          <linearGradient id="tentacleCyan" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#67E8F9" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
          <linearGradient
            id="tentacleViolet"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#A78BFA" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
          <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.85" />
            <stop offset="50%" stopColor="#8B5CF6" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
          </radialGradient>
          <filter
            id="emblemGlow"
            x="-40%"
            y="-40%"
            width="180%"
            height="180%"
          >
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="eyeGlow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Orbiting deterministic micro-particles */}
        {ORBIT_PARTICLES.map((p, idx) => {
          const theta = p.angleOffset + frame * p.speed;
          const x = Math.cos(theta) * p.radiusX;
          const y = Math.sin(theta) * p.radiusY;
          const pOpacity =
            (0.28 + 0.55 * (0.5 + 0.5 * Math.sin(frame * 0.06 + p.phase))) *
            (1 - strokeReveal * 0.6);
          return (
            <circle
              key={idx}
              cx={x.toFixed(2)}
              cy={y.toFixed(2)}
              r={p.size}
              fill={p.isCyan ? COLORS.cyanGlow : COLORS.violetGlow}
              opacity={pOpacity.toFixed(3)}
            />
          );
        })}

        {/* Ambient central halo behind mantle */}
        <circle
          cx="0"
          cy="-12"
          r={118 + breath * 14}
          fill="url(#coreGlow)"
          opacity={0.42 + breath * 0.16}
        />

        {/* 8 Symmetrical Bioluminescent Tentacles */}
        {TENTACLE_SPECS.map((t) => {
          const sway = Math.sin(frame * 0.042 + t.index * 0.9);
          const d = t.basePath(sway);
          const grad = t.isCyan ? "url(#tentacleCyan)" : "url(#tentacleViolet)";
          const glowColor = t.isCyan ? COLORS.cyan : COLORS.violet;
          const filamentColor = t.isCyan ? "#E0F9FF" : "#EDE9FE";
          const dashOffset = (t.dashLen * strokeReveal).toFixed(2);

          return (
            <g key={t.id}>
              {/* Wide soft outer glow */}
              <path
                d={d}
                fill="none"
                stroke={glowColor}
                strokeWidth="12"
                strokeLinecap="round"
                opacity={0.22}
                strokeDasharray={t.dashLen}
                strokeDashoffset={dashOffset}
              />
              {/* Main gradient stroke */}
              <path
                d={d}
                fill="none"
                stroke={grad}
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeDasharray={t.dashLen}
                strokeDashoffset={dashOffset}
                filter="url(#emblemGlow)"
              />
              {/* Crisp bright inner filament */}
              <path
                d={d}
                fill="none"
                stroke={filamentColor}
                strokeWidth="1.25"
                strokeLinecap="round"
                opacity={0.85}
                strokeDasharray={t.dashLen}
                strokeDashoffset={dashOffset}
              />
              {/* Bioluminescent node dots */}
              {t.nodes.map((node, ni) => {
                const dotAlpha = interpolate(
                  frame,
                  [600 + ni * 16, 635 + ni * 16],
                  [0, 1],
                  { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                );
                const dySway = sway * (ni + 1) * 3.8;
                return (
                  <g key={ni} opacity={dotAlpha}>
                    <circle
                      cx={node.x}
                      cy={(node.y + dySway).toFixed(2)}
                      r={node.r * 2.1}
                      fill={glowColor}
                      opacity={0.25}
                    />
                    <circle
                      cx={node.x}
                      cy={(node.y + dySway).toFixed(2)}
                      r={node.r}
                      fill={filamentColor}
                    />
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* Central Mantle / Geometric Head */}
        <g filter="url(#emblemGlow)">
          {/* Rounded-teardrop faceted obsidian silhouette */}
          <path
            d="M 0 -132 C 48 -132 76 -84 72 -30 C 69 12 46 48 0 54 C -46 48 -69 12 -72 -30 C -76 -84 -48 -132 0 -132 Z"
            fill="url(#mantleFill)"
            stroke="url(#mantleRim)"
            strokeWidth="3.2"
          />

          {/* Subtle faceted geometric crest lines */}
          <path
            d="M 0 -132 L 0 -92 M -44 -90 L 0 -92 L 44 -90 M -62 -36 L -28 -68 L 0 -92 L 28 -68 L 62 -36"
            fill="none"
            stroke="rgba(167, 139, 250, 0.32)"
            strokeWidth="1.2"
          />

          {/* Layered inner fractal diamond/hex core */}
          <g
            transform={`translate(0, -52) scale(${(0.95 + breath * 0.08).toFixed(3)})`}
          >
            <polygon
              points="0,-32 28,-16 28,16 0,32 -28,16 -28,-16"
              fill="rgba(139, 92, 246, 0.14)"
              stroke="#A78BFA"
              strokeWidth="1.4"
              opacity={0.65 + breath * 0.3}
            />
            <polygon
              points="0,-19 16,0 0,19 -16,0"
              fill="rgba(34, 211, 238, 0.22)"
              stroke="#67E8F9"
              strokeWidth="1.4"
              opacity={0.78 + breath * 0.22}
            />
            <circle
              cx="0"
              cy="0"
              r={4.2 + breath * 1.4}
              fill="#F1F5F9"
              opacity={0.92}
            />
          </g>
        </g>

        {/* Symmetric glowing angled bioluminescent cyan eye slits */}
        <g filter="url(#eyeGlow)">
          <path
            d="M -42 -2 L -14 10 L -18 16 L -40 8 Z"
            fill={COLORS.cyanGlow}
            opacity={0.88 + breath * 0.12}
          />
          <path
            d="M 42 -2 L 14 10 L 18 16 L 40 8 Z"
            fill={COLORS.cyanGlow}
            opacity={0.88 + breath * 0.12}
          />
          <path
            d="M -36 1.5 L -18 9"
            stroke="#F1F5F9"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M 36 1.5 L 18 9"
            stroke="#F1F5F9"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
};

export const Act6_MetaPayoff: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Chapter 1: 3D Camera Pullback
  const pullT = interpolate(frame, [0, 170], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const stageRotateX = interpolate(pullT, [0, 1], [12, 0]);
  const stageScale = interpolate(pullT, [0, 1], [1.48, 0.94]);
  const stageTranslateY = interpolate(pullT, [0, 1], [28, 0]);

  // Chapter 2/3 emblem vertical glide & scale
  const glideT = interpolate(frame, [760, 840], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const emblemCenterY = interpolate(glideT, [0, 1], [500, 355]);
  const emblemScale = interpolate(glideT, [0, 1], [1.0, 0.88]);

  // Chapter 2 shockwave rings (frames 560-650)
  const shockT = interpolate(frame, [560, 650], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const shockRadius = interpolate(shockT, [0, 1], [10, 560]);
  const shockOpacity = interpolate(shockT, [0, 0.12, 1], [0, 0.85, 0]);
  const innerShockRadius = interpolate(shockT, [0, 1], [4, 340]);
  const innerShockOpacity = interpolate(shockT, [0, 0.18, 1], [0, 0.58, 0]);

  // Chapter 3 typography springs
  const titleSpring = spring({
    frame: Math.max(0, frame - 790),
    fps,
    config: SPRING_FLUID,
  });
  const titleOpacity = interpolate(frame, [790, 816], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const titleY = interpolate(titleSpring, [0, 1], [28, 0]);

  const dividerWidth = interpolate(frame, [808, 856], [0, 420], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  const taglineSpring = spring({
    frame: Math.max(0, frame - 820),
    fps,
    config: SPRING_SNAPPY,
  });
  const taglineOpacity = interpolate(frame, [820, 845], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const taglineY = interpolate(taglineSpring, [0, 1], [18, 0]);

  const repoSpring = spring({
    frame: Math.max(0, frame - 845),
    fps,
    config: SPRING_SNAPPY,
  });
  const repoOpacity = interpolate(frame, [845, 870], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const repoY = interpolate(repoSpring, [0, 1], [16, 0]);

  // Subtle ambient grid dimming during Chapter 3 end card
  const gridOpacity = interpolate(frame, [740, 840], [0.15, 0.08], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Chapter 3 deep breathing radial aura
  const auraBreath = 0.5 + 0.5 * Math.sin(frame * 0.038);
  const auraOpacity = interpolate(frame, [750, 840], [0, 0.34], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Final exponential fade-out (frames 1110-1200)
  const fadeT = interpolate(frame, [1110, 1200], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOpacity = Math.pow(fadeT, 2.2);

  return (
    <SceneFade durationInFrames={1200} fadeInFrames={20} fadeOutFrames={0}>
      <ObsidianCanvas accentColor={COLORS.violet} gridOpacity={gridOpacity}>
        {/* Chapter 3 deep breathing radial aura behind emblem */}
        {frame >= 740 && (
          <AbsoluteFill
            style={{
              pointerEvents: "none",
              opacity: auraOpacity * (0.8 + auraBreath * 0.2),
              backgroundImage: `radial-gradient(circle 520px at 960px ${emblemCenterY}px, rgba(139, 92, 246, 0.42) 0%, rgba(34, 211, 238, 0.16) 42%, transparent 72%)`,
            }}
          />
        )}

        {/* Persistent Top Header Badge */}
        <div
          style={{
            position: "absolute",
            top: 52,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 20,
          }}
        >
          <KineticBadge
            text={ACTS.act6.label}
            color={COLORS.emerald}
            size="lg"
            dot
            enterFrame={10}
            exitFrame={740}
          />
        </div>

        {/* Chapters 1 & 2: 3D Pullback Mosaic & Curved Radial Convergence */}
        {frame < 615 && (
          <AbsoluteFill
            style={{
              perspective: 1400,
              overflow: "visible",
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                position: "relative",
                width: 1920,
                height: 1080,
                transformOrigin: "50% 50%",
                transform: `translateY(${stageTranslateY.toFixed(2)}px) rotateX(${stageRotateX.toFixed(3)}deg) scale(${stageScale.toFixed(4)})`,
              }}
            >
              {/* Curved energy trail streaks & trailing orbs during convergence */}
              {frame >= 475 && (
                <svg
                  width="1920"
                  height="1080"
                  viewBox="0 0 1920 1080"
                  style={{
                    position: "absolute",
                    inset: 0,
                    overflow: "visible",
                  }}
                >
                  <defs>
                    <filter
                      id="trailGlow"
                      x="-20%"
                      y="-20%"
                      width="140%"
                      height="140%"
                    >
                      <feGaussianBlur stdDeviation="3.5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  {ACT_CARDS.map((card, index) => {
                    const startT = 480 + index * 10;
                    const t = interpolate(frame, [startT, startT + 80], [0, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                      easing: Easing.inOut(Easing.cubic),
                    });
                    if (t <= 0 || t >= 1) return null;

                    const startPt: Point = {
                      x: COL_LEFTS[card.col] + CARD_WIDTH / 2,
                      y: ROW_TOPS[card.row] + CARD_HEIGHT / 2,
                    };
                    const endPt: Point = {
                      x: CONVERGE_CENTER_X,
                      y: CONVERGE_CENTER_Y,
                    };
                    const ctrlPt = getCardArcControl(
                      startPt,
                      endPt,
                      card.curveBend,
                    );
                    const pathD = `M ${startPt.x} ${startPt.y} Q ${ctrlPt.x} ${ctrlPt.y} ${endPt.x} ${endPt.y}`;
                    const streakOpacity = interpolate(
                      t,
                      [0, 0.2, 0.85, 1],
                      [0, 0.65, 0.45, 0],
                    );

                    return (
                      <g key={`trail-${card.id}`}>
                        <path
                          d={pathD}
                          fill="none"
                          stroke={
                            index % 2 === 0 ? COLORS.cyan : COLORS.violetGlow
                          }
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          opacity={streakOpacity}
                          filter="url(#trailGlow)"
                        />
                        {[0.06, 0.12, 0.18, 0.24].map((lag, li) => {
                          const ot = Math.max(0, t - lag);
                          if (ot <= 0) return null;
                          const pt = quadBezierPoint(
                            startPt,
                            ctrlPt,
                            endPt,
                            ot,
                          );
                          return (
                            <circle
                              key={li}
                              cx={pt.x.toFixed(2)}
                              cy={pt.y.toFixed(2)}
                              r={5.5 - li * 1.1}
                              fill={
                                index % 2 === 0
                                  ? COLORS.cyanGlow
                                  : COLORS.violetGlow
                              }
                              opacity={(0.75 - li * 0.16) * (1 - t * 0.5)}
                              filter="url(#trailGlow)"
                            />
                          );
                        })}
                      </g>
                    );
                  })}
                </svg>
              )}

              {/* 6 Act Scene Cards */}
              {ACT_CARDS.map((card, index) => {
                const startX = COL_LEFTS[card.col];
                const startY = ROW_TOPS[card.row];
                const startPt: Point = {
                  x: startX + CARD_WIDTH / 2,
                  y: startY + CARD_HEIGHT / 2,
                };
                const endPt: Point = {
                  x: CONVERGE_CENTER_X,
                  y: CONVERGE_CENTER_Y,
                };
                const ctrlPt = getCardArcControl(
                  startPt,
                  endPt,
                  card.curveBend,
                );

                const flightStart = 480 + index * 10;
                const flightT = interpolate(
                  frame,
                  [flightStart, flightStart + 80],
                  [0, 1],
                  {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                    easing: Easing.inOut(Easing.cubic),
                  },
                );

                const curPt =
                  flightT > 0
                    ? quadBezierPoint(startPt, ctrlPt, endPt, flightT)
                    : startPt;
                const dx = curPt.x - startPt.x;
                const dy = curPt.y - startPt.y;
                const tang = quadBezierTangent(startPt, ctrlPt, endPt, flightT);
                const rawAngle =
                  (Math.atan2(tang.y, tang.x) * 180) / Math.PI;
                const rotateDeg =
                  flightT > 0
                    ? Math.sin(flightT * Math.PI) *
                      Math.max(-24, Math.min(24, rawAngle * 0.16))
                    : 0;
                const flightScale = interpolate(flightT, [0, 1], [1, 0.08]);
                const flightOpacity = interpolate(
                  flightT,
                  [0, 0.72, 1],
                  [1, 0.92, 0],
                );

                const isMerged = frame >= card.mergeFrame;
                const mergePulseT = isMerged
                  ? interpolate(
                      frame,
                      [card.mergeFrame, card.mergeFrame + 10, card.mergeFrame + 32],
                      [0, 1, 0],
                      { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
                    )
                  : 0;

                return (
                  <div
                    key={card.id}
                    style={{
                      position: "absolute",
                      left: startX,
                      top: startY,
                      width: CARD_WIDTH,
                      height: CARD_HEIGHT,
                      opacity: flightOpacity,
                      transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${rotateDeg.toFixed(2)}deg) scale(${flightScale.toFixed(4)})`,
                      transformOrigin: "center center",
                    }}
                  >
                    <CodeCard
                      title={card.title}
                      subtitle={card.subtitle}
                      badge={isMerged ? "MERGED" : "BUILDING"}
                      badgeColor={isMerged ? COLORS.emerald : COLORS.amber}
                      accentColor={card.accentColor}
                      lines={card.lines}
                      width={CARD_WIDTH}
                      height={CARD_HEIGHT}
                      enterFrame={card.enterFrame}
                    />
                    {/* Emerald border & glow pulse ring on merge */}
                    {mergePulseT > 0 && (
                      <div
                        style={{
                          position: "absolute",
                          inset: -2,
                          borderRadius: 16,
                          border: `2px solid ${COLORS.emerald}`,
                          boxShadow: SHADOWS.emeraldGlow,
                          opacity: mergePulseT,
                          pointerEvents: "none",
                        }}
                      />
                    )}
                  </div>
                );
              })}

              {/* Audio Soundtrack Card */}
              <AudioSoundtrackCard frame={frame} fps={fps} />

              {/* Build Telemetry & Render Card */}
              <BuildTelemetryCard frame={frame} fps={fps} />
            </div>
          </AbsoluteFill>
        )}

        {/* Chapter 2: Expanding Bioluminescent Shockwave Ring */}
        {frame >= 558 && frame <= 654 && (
          <svg
            width="1920"
            height="1080"
            viewBox="0 0 1920 1080"
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
            }}
          >
            <defs>
              <linearGradient
                id="shockGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="#67E8F9" />
                <stop offset="50%" stopColor="#A78BFA" />
                <stop offset="100%" stopColor="#10B981" />
              </linearGradient>
            </defs>
            <circle
              cx="960"
              cy="500"
              r={shockRadius.toFixed(2)}
              fill="none"
              stroke="url(#shockGrad)"
              strokeWidth={(3.5 * (1 - shockT * 0.55)).toFixed(2)}
              opacity={shockOpacity.toFixed(3)}
            />
            <circle
              cx="960"
              cy="500"
              r={innerShockRadius.toFixed(2)}
              fill="none"
              stroke={COLORS.cyanGlow}
              strokeWidth="1.5"
              opacity={innerShockOpacity.toFixed(3)}
            />
          </svg>
        )}

        {/* Chapters 2 & 3: Custom Geometric Fractalpus Emblem */}
        <FractalpusEmblem
          frame={frame}
          fps={fps}
          centerY={emblemCenterY}
          emblemScale={emblemScale}
        />

        {/* Chapter 3: Iconic Minimal End Card Typography Stack */}
        {frame >= 785 && (
          <div
            style={{
              position: "absolute",
              top: 580,
              left: 0,
              right: 0,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              pointerEvents: "none",
            }}
          >
            {/* Hero Title */}
            <div
              style={{
                fontFamily: FONTS.sans,
                fontSize: 88,
                fontWeight: 800,
                letterSpacing: "0.26em",
                paddingLeft: "0.26em",
                color: COLORS.textPrimary,
                textShadow:
                  "0 0 36px rgba(139, 92, 246, 0.5), 0 0 14px rgba(34, 211, 238, 0.28)",
                lineHeight: 1.08,
                opacity: titleOpacity,
                transform: `translateY(${titleY.toFixed(2)}px)`,
              }}
            >
              FRACTALPUS
            </div>

            {/* Hairline Divider */}
            <div
              style={{
                marginTop: 22,
                width: dividerWidth,
                height: 2,
                borderRadius: 999,
                background: `linear-gradient(90deg, transparent, ${COLORS.cyan}, ${COLORS.violetGlow}, transparent)`,
                boxShadow: "0 0 14px rgba(34, 211, 238, 0.35)",
              }}
            />

            {/* Tagline */}
            <div
              style={{
                marginTop: 26,
                fontFamily: FONTS.mono,
                fontSize: 20,
                fontWeight: 600,
                letterSpacing: "0.22em",
                paddingLeft: "0.22em",
                color: COLORS.cyanGlow,
                opacity: taglineOpacity,
                transform: `translateY(${taglineY.toFixed(2)}px)`,
              }}
            >
              THIS VIDEO WAS BUILT BY FRACTALPUS
            </div>

            {/* Monospace Repo URL Pill */}
            <div
              style={{
                marginTop: 28,
                padding: "12px 28px",
                borderRadius: 999,
                backgroundColor: COLORS.bgGlass,
                backdropFilter: "blur(12px)",
                border: `1px solid ${COLORS.borderCyan}`,
                boxShadow:
                  "0 0 22px rgba(34, 211, 238, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
                fontFamily: FONTS.mono,
                fontSize: 22,
                fontWeight: 500,
                letterSpacing: "0.02em",
                color: COLORS.textPrimary,
                opacity: repoOpacity,
                transform: `translateY(${repoY.toFixed(2)}px)`,
              }}
            >
              github.com/josh-p-dev/Fractalpus
            </div>
          </div>
        )}

        {/* Final gentle exponential fade-out (frames 1110-1200) */}
        <AbsoluteFill
          style={{
            backgroundColor: "#000000",
            opacity: fadeOpacity,
            pointerEvents: "none",
          }}
        />
      </ObsidianCanvas>
    </SceneFade>
  );
};
