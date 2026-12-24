import React from "react";
import {
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  CodeCard,
  ContextMeter,
  GlowingNode,
  KineticBadge,
  ObsidianCanvas,
  SceneFade,
  TentacleEdge,
} from "../components";
import {
  COLORS,
  FONTS,
  SHADOWS,
  SPRING_FLUID,
  SPRING_SNAPPY,
  SPRING_TENTACLE,
} from "../theme/tokens";
import { ACTS, VIDEO_HEIGHT, VIDEO_WIDTH } from "../types/storyboard";

const clamp = (n: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, n));

const easeInOutCubic = (t: number): number => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

const easeOutCubic = (t: number): number => {
  const x = clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
};

const withAlpha = (color: string, alpha: number): string => {
  const a = clamp(alpha, 0, 1);
  const trimmed = color.trim();
  const rgbMatch = trimmed.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*[\d.]+)?\s*\)$/i
  );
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

const PHASES = [
  { id: "01", label: "THRESHOLD", start: 0, end: 359, color: COLORS.amber },
  { id: "02", label: "CRYSTALLIZE", start: 360, end: 839, color: COLORS.violetGlow },
  { id: "03", label: "TRANSFER", start: 840, end: 1259, color: COLORS.cyanGlow },
  { id: "04", label: "FULL SPEED", start: 1260, end: 1499, color: COLORS.emerald },
] as const;

const STATE_PILLS = [
  { id: "plan", label: "PLAN", enterFrame: 415, color: COLORS.violetGlow },
  { id: "receipts", label: "RECEIPTS", enterFrame: 445, color: COLORS.cyanGlow },
  { id: "next", label: "NEXT STEP", enterFrame: 475, color: COLORS.emerald },
] as const;

const renderPillIcon = (id: (typeof STATE_PILLS)[number]["id"], color: string) => {
  if (id === "plan") {
    return (
      <svg width={12} height={12} viewBox="0 0 16 16" fill="none">
        <path
          d="M3 4.5H13M3 8H10.5M3 11.5H8"
          stroke={color}
          strokeWidth={1.8}
          strokeLinecap="round"
        />
        <circle cx={12.5} cy={11.5} r={1.6} fill={color} />
      </svg>
    );
  }
  if (id === "receipts") {
    return (
      <svg width={12} height={12} viewBox="0 0 16 16" fill="none">
        <path
          d="M8 1.8L13 3.8V7.6C13 10.9 10.8 13.4 8 14.3C5.2 13.4 3 10.9 3 7.6V3.8L8 1.8Z"
          stroke={color}
          strokeWidth={1.5}
          strokeLinejoin="round"
        />
        <path
          d="M5.7 8.1L7.3 9.7L10.4 6.5"
          stroke={color}
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width={12} height={12} viewBox="0 0 16 16" fill="none">
      <path
        d="M3 8H12.5M9 4.5L12.5 8L9 11.5"
        stroke={color}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

const NODE_Y = 450;
const CIRCLE_CENTER_Y = 412;
const SHIFT1_X = 460;
const CRYSTAL_SPAWN_X = 960;
const SHIFT2_X = 1460;

export const Act4_ShiftHandoff: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Gentle camera zoom settle across opening beats
  const cameraScale = interpolate(frame, [0, 420], [1.03, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Header entrance
  const headerProgress = spring({
    frame: Math.max(0, frame - 12),
    fps,
    config: SPRING_FLUID,
  });
  const headerOpacity = frame < 12 ? 0 : interpolate(headerProgress, [0, 1], [0, 1]);

  // Phase 1: Shift 1 context rises smoothly 52 -> 68 across frames 0..280
  const shift1Context = interpolate(frame, [0, 280], [52, 68], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const isThreshold = frame >= 180;

  // Threshold halo around Shift 1 (frames 180..900)
  const haloEnter = interpolate(frame, [180, 215], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const haloExit = interpolate(frame, [860, 905], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const haloOpacity = haloEnter * haloExit;
  const haloPulse = Math.sin(frame * 0.14);
  const haloRadius = 103 + haloPulse * 5;
  const haloColor = interpolateColors(
    Math.sin(frame * 0.08) * 0.5 + 0.5,
    [0, 1],
    [COLORS.amber, COLORS.cyanGlow]
  );

  // Shift 1 archiving fade (frames 920..1200)
  const shift1Dim = interpolate(frame, [920, 1200], [1, 0.52], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const shift1CardExit = interpolate(frame, [900, 1020], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const archiveEnter = spring({
    frame: Math.max(0, frame - 935),
    fps,
    config: SPRING_FLUID,
  });
  const archiveOpacity =
    frame < 935
      ? 0
      : interpolate(archiveEnter, [0, 1], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

  // Shift 1 deterministic animated code bars
  const s1Tick = Math.sin(frame * 0.09);
  const s1Lines = [
    { widthPct: 48 + s1Tick * 4, indent: 0, color: COLORS.cyanGlow },
    { widthPct: 76 - s1Tick * 3, indent: 1, color: isThreshold ? COLORS.amber : COLORS.cyan },
    { widthPct: 62 + Math.cos(frame * 0.07) * 5, indent: 1, color: COLORS.textSecondary },
    { widthPct: 84 + Math.sin(frame * 0.11) * 4, indent: 2, color: isThreshold ? COLORS.amber : COLORS.emerald },
    { widthPct: 44 + Math.cos(frame * 0.12) * 5, indent: 2, color: COLORS.violetGlow },
    { widthPct: 68 - Math.sin(frame * 0.06) * 4, indent: 1, color: COLORS.cyanGlow },
  ];

  // Phase 2: Handoff Crystal spawn & geometry
  const crystalSpawn = spring({
    frame: Math.max(0, frame - 360),
    fps,
    config: SPRING_TENTACLE,
  });
  const crystalVisible = frame >= 360 && frame <= 1065;

  // Phase 3: Crystal glide from 960 -> 1460 along y=412 (frames 840..1025)
  const rawGlideT = interpolate(frame, [840, 1025], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const glideT = easeInOutCubic(rawGlideT);
  const crystalX = interpolate(glideT, [0, 1], [CRYSTAL_SPAWN_X, SHIFT2_X]);
  const crystalY = CIRCLE_CENTER_Y + Math.sin(frame * 0.08) * (1 - rawGlideT) * 4;

  // Merge shrink into Shift 2 (frames 1018..1052)
  const mergeProgress = interpolate(frame, [1018, 1052], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const crystalBaseScale = interpolate(crystalSpawn, [0, 1], [0.2, 1]);
  const crystalScale = crystalBaseScale * interpolate(mergeProgress, [0, 1], [1, 0.08]);
  const crystalOpacity =
    frame < 360
      ? 0
      : interpolate(crystalSpawn, [0, 0.35, 1], [0, 0.9, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }) * interpolate(mergeProgress, [0, 0.75, 1], [1, 0.7, 0]);

  const crystalOrbitDeg = (frame - 360) * 0.65;
  const crystalLabelOpacity =
    frame < 380
      ? 0
      : interpolate(frame, [380, 415], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }) *
        interpolate(frame, [835, 872], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });

  // Trailing orbital dots during glide (frames 840..1045)
  const showTrail = frame >= 840 && frame <= 1045;
  const trailDots = [1, 2, 3].map((idx) => {
    const delayedRaw = interpolate(
      frame - idx * 7,
      [840, 1025],
      [0, 1],
      { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
    );
    const delayedT = easeInOutCubic(delayedRaw);
    const dx = interpolate(delayedT, [0, 1], [CRYSTAL_SPAWN_X, SHIFT2_X]);
    const dy =
      CIRCLE_CENTER_Y +
      Math.sin((frame - idx * 14) * 0.22) * (1 - delayedRaw * 0.65) * 14;
    const dotOpacity =
      interpolate(rawGlideT, [0, 0.08, 0.95, 1], [0, 0.85, 0.85, 0]) *
      (1 - idx * 0.18);
    return {
      key: `trail-${idx}`,
      x: dx,
      y: dy,
      r: 7 - idx * 1.3,
      color: idx === 1 ? COLORS.cyanGlow : idx === 2 ? COLORS.violetGlow : COLORS.emerald,
      opacity: dotOpacity,
    };
  });

  // Shift 2 context rises 4 -> 11 smoothly across docking & Phase 4
  const shift2Context = interpolate(frame, [640, 1030, 1480], [4, 6, 11], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const shift2Sublabel =
    frame >= 1260
      ? `HEALTHY ${Math.round(shift2Context)}%`
      : `FRESH ${Math.round(shift2Context)}%`;

  const shift2MeterOpacity = interpolate(frame, [640, 680], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Emerald verification shockwave ring on docking (frames 1025..1140)
  const shock1Progress = interpolate(frame, [1025, 1140], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const shock1Radius = interpolate(easeOutCubic(shock1Progress), [0, 1], [82, 195]);
  const shock1Opacity =
    frame < 1025 || frame > 1145
      ? 0
      : interpolate(shock1Progress, [0, 0.1, 1], [0, 0.95, 0]);

  const shock2Progress = interpolate(frame, [1032, 1122], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const shock2Radius = interpolate(easeOutCubic(shock2Progress), [0, 1], [82, 150]);
  const shock2Opacity =
    frame < 1032 || frame > 1126
      ? 0
      : interpolate(shock2Progress, [0, 0.12, 1], [0, 0.78, 0]);

  // Phase 4 hero emphasis on Shift 2
  const heroAuraOpacity = interpolate(frame, [1220, 1300], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const heroAuraPulse = 0.88 + 0.12 * Math.sin(frame * 0.1);

  const s2Tick = Math.sin(frame * 0.22);
  const s2Lines = [
    { widthPct: 58 + s2Tick * 8, indent: 0, color: COLORS.emerald },
    { widthPct: 86 - Math.cos(frame * 0.2) * 7, indent: 1, color: COLORS.cyanGlow },
    { widthPct: 72 + Math.sin(frame * 0.25) * 9, indent: 1, color: COLORS.emerald },
    { widthPct: 92 - s2Tick * 5, indent: 2, color: COLORS.cyan },
    { widthPct: 64 + Math.cos(frame * 0.18) * 8, indent: 2, color: COLORS.textPrimary },
    { widthPct: 80 + Math.sin(frame * 0.28) * 6, indent: 1, color: COLORS.emerald },
  ];

  // Phase 4 bottom metric chip
  const metricChipOpacity = interpolate(frame, [1285, 1318], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const metricChipY = interpolate(frame, [1285, 1318], [10, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Active phase for header stepper
  const activePhaseIndex = PHASES.findIndex(
    (p) => frame >= p.start && frame <= p.end
  );

  return (
    <ObsidianCanvas accentColor={COLORS.cyanGlow} gridOpacity={0.14}>
      <SceneFade
        durationInFrames={ACTS.act4.durationInFrames}
        fadeInFrames={18}
        fadeOutFrames={20}
      >
        {/* Persistent Top Header Bar */}
        <div
          style={{
            position: "absolute",
            left: 72,
            top: 64,
            zIndex: 30,
          }}
        >
          <KineticBadge
            text="ACT 04 · 1:25–1:50"
            color={COLORS.cyanGlow}
            enterFrame={12}
            size="sm"
          />
        </div>

        {/* Center 4-Phase Micro-Stepper Pill Bar */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 66,
            transform: "translateX(-50%)",
            display: "flex",
            alignItems: "center",
            gap: 6,
            padding: "5px 8px",
            borderRadius: 999,
            backgroundColor: COLORS.bgGlass,
            border: `1px solid ${COLORS.borderCyan}`,
            boxShadow: SHADOWS.card,
            opacity: headerOpacity,
            zIndex: 30,
          }}
        >
          {PHASES.map((phase, idx) => {
            const isActive = idx === activePhaseIndex;
            const isDone = idx < activePhaseIndex;
            return (
              <div
                key={phase.id}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "4px 11px",
                  borderRadius: 999,
                  backgroundColor: isActive
                    ? withAlpha(phase.color, 0.16)
                    : "transparent",
                  border: `1px solid ${
                    isActive ? withAlpha(phase.color, 0.65) : "transparent"
                  }`,
                  fontFamily: FONTS.mono,
                  fontSize: 10,
                  fontWeight: isActive ? 700 : 500,
                  letterSpacing: "0.09em",
                  color: isActive
                    ? COLORS.textPrimary
                    : isDone
                      ? withAlpha(COLORS.emerald, 0.85)
                      : COLORS.textMuted,
                  whiteSpace: "nowrap",
                }}
              >
                <span
                  style={{
                    width: 5,
                    height: 5,
                    borderRadius: "50%",
                    backgroundColor: isActive
                      ? phase.color
                      : isDone
                        ? COLORS.emerald
                        : COLORS.textMuted,
                    boxShadow: isActive ? `0 0 8px ${phase.color}` : "none",
                  }}
                />
                <span>{phase.id}</span>
                <span>{phase.label}</span>
              </div>
            );
          })}
        </div>

        {/* Right Header Label */}
        <div
          style={{
            position: "absolute",
            right: 72,
            top: 70,
            fontFamily: FONTS.mono,
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: "0.14em",
            color: COLORS.textSecondary,
            textTransform: "uppercase",
            opacity: headerOpacity,
            zIndex: 30,
          }}
        >
          {ACTS.act4.label}
        </div>

        {/* Main Stage with subtle camera scale settle */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            width: VIDEO_WIDTH,
            height: VIDEO_HEIGHT,
            transform: `scale(${cameraScale.toFixed(4)})`,
            transformOrigin: "center center",
          }}
        >
          {/* Radiant TentacleEdge bridge between Shift 1 and Shift 2 visual centers */}
          <TentacleEdge
            from={{ x: 542, y: CIRCLE_CENTER_Y }}
            to={{ x: 1378, y: CIRCLE_CENTER_Y }}
            color={COLORS.cyanGlow}
            enterFrame={530}
            drawDuration={65}
            strokeWidth={3}
            pulseCount={3}
            pulseSpeed={0.011}
            curvature={0.28}
            opacity={0.85}
          />

          {/* Shift 2 Hero Emerald Radial Aura (Phase 4) */}
          {heroAuraOpacity > 0 && (
            <div
              style={{
                position: "absolute",
                left: SHIFT2_X - 240,
                top: CIRCLE_CENTER_Y - 240,
                width: 480,
                height: 480,
                borderRadius: "50%",
                backgroundImage: `radial-gradient(circle, ${withAlpha(
                  COLORS.emerald,
                  0.24 * heroAuraPulse
                )} 0%, ${withAlpha(COLORS.cyanGlow, 0.08)} 42%, transparent 72%)`,
                opacity: heroAuraOpacity,
                pointerEvents: "none",
              }}
            />
          )}

          {/* SVG Overlay: Threshold Halo, Shockwave Rings, Trailing Dots */}
          <svg
            width={VIDEO_WIDTH}
            height={VIDEO_HEIGHT}
            viewBox={`0 0 ${VIDEO_WIDTH} ${VIDEO_HEIGHT}`}
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              overflow: "visible",
            }}
          >
            <defs>
              {/* Fade the Shift 1 threshold halo out cleanly above the SHIFT 1 · L2 label */}
              <linearGradient
                id="act4-halo-fade"
                gradientUnits="userSpaceOnUse"
                x1={0}
                y1={468}
                x2={0}
                y2={494}
              >
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity={1} />
                <stop offset="100%" stopColor="#000000" stopOpacity={1} />
              </linearGradient>
              <mask id="act4-halo-mask">
                <rect
                  x={SHIFT1_X - 150}
                  y={CIRCLE_CENTER_Y - 150}
                  width={300}
                  height={150 + 56}
                  fill="#FFFFFF"
                />
                <rect
                  x={SHIFT1_X - 150}
                  y={468}
                  width={300}
                  height={120}
                  fill="url(#act4-halo-fade)"
                />
              </mask>
            </defs>

            {/* Amber dashed threshold halo around Shift 1 */}
            {haloOpacity > 0.01 && (
              <g
                mask="url(#act4-halo-mask)"
                opacity={haloOpacity * (0.72 + 0.28 * Math.abs(haloPulse))}
              >
                <circle
                  cx={SHIFT1_X}
                  cy={CIRCLE_CENTER_Y}
                  r={haloRadius + 6}
                  fill="none"
                  stroke={withAlpha(COLORS.amber, 0.22)}
                  strokeWidth={2}
                />
                <circle
                  cx={SHIFT1_X}
                  cy={CIRCLE_CENTER_Y}
                  r={haloRadius}
                  fill="none"
                  stroke={haloColor}
                  strokeWidth={2.5}
                  strokeDasharray="10 8"
                  transform={`rotate(${(frame * 0.45).toFixed(2)} ${SHIFT1_X} ${CIRCLE_CENTER_Y})`}
                />
              </g>
            )}

            {/* Trailing orbital dots during Crystal glide */}
            {showTrail &&
              trailDots.map(
                (dot) =>
                  dot.opacity > 0.01 && (
                    <g key={dot.key} opacity={dot.opacity}>
                      <circle
                        cx={dot.x}
                        cy={dot.y}
                        r={dot.r * 2.2}
                        fill={withAlpha(dot.color, 0.25)}
                      />
                      <circle cx={dot.x} cy={dot.y} r={dot.r} fill={dot.color} />
                      <circle cx={dot.x} cy={dot.y} r={dot.r * 0.45} fill="#FFFFFF" />
                    </g>
                  )
              )}

            {/* Expanding emerald verification shockwave rings on Shift 2 docking */}
            {shock1Opacity > 0.01 && (
              <circle
                cx={SHIFT2_X}
                cy={CIRCLE_CENTER_Y}
                r={shock1Radius}
                fill="none"
                stroke={COLORS.emerald}
                strokeWidth={3.5}
                opacity={shock1Opacity}
              />
            )}
            {shock2Opacity > 0.01 && (
              <circle
                cx={SHIFT2_X}
                cy={CIRCLE_CENTER_Y}
                r={shock2Radius}
                fill="none"
                stroke={COLORS.cyanGlow}
                strokeWidth={2.5}
                strokeDasharray="8 6"
                opacity={shock2Opacity}
              />
            )}
          </svg>

          {/* Shift 1 Archived Glassmorphic Capsule */}
          {archiveOpacity > 0.01 && (
            <div
              style={{
                position: "absolute",
                left: 228,
                top: 288,
                width: 464,
                height: 422,
                borderRadius: 28,
                background: `linear-gradient(180deg, ${withAlpha(
                  COLORS.bgElevated,
                  0.66
                )} 0%, ${withAlpha(COLORS.bg, 0.72)} 100%)`,
                border: `1.5px solid ${withAlpha(COLORS.cyanGlow, 0.32)}`,
                boxShadow: `${SHADOWS.card}, inset 0 1px 0 rgba(255,255,255,0.06)`,
                opacity: archiveOpacity,
                pointerEvents: "none",
                zIndex: 8,
              }}
            >
              {/* Top archive pill badge */}
              <div
                style={{
                  position: "absolute",
                  top: 16,
                  left: "50%",
                  transform: "translateX(-50%)",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 7,
                  padding: "4px 12px",
                  borderRadius: 999,
                  backgroundColor: withAlpha(COLORS.bg, 0.85),
                  border: `1px solid ${withAlpha(COLORS.textSecondary, 0.38)}`,
                  fontFamily: FONTS.mono,
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  color: COLORS.textSecondary,
                  whiteSpace: "nowrap",
                }}
              >
                <svg width={11} height={11} viewBox="0 0 16 16" fill="none">
                  <rect
                    x={3.2}
                    y={7}
                    width={9.6}
                    height={6.6}
                    rx={1.8}
                    stroke={COLORS.cyanGlow}
                    strokeWidth={1.5}
                  />
                  <path
                    d="M5.4 7V5.2C5.4 3.76 6.56 2.6 8 2.6C9.44 2.6 10.6 3.76 10.6 5.2V7"
                    stroke={COLORS.cyanGlow}
                    strokeWidth={1.5}
                    strokeLinecap="round"
                  />
                </svg>
                <span>ARCHIVED · 68%</span>
              </div>

              {/* Bottom clean mono sublabel */}
              <div
                style={{
                  position: "absolute",
                  top: 374,
                  left: 0,
                  right: 0,
                  textAlign: "center",
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.16em",
                  color: withAlpha(COLORS.cyanGlow, 0.78),
                }}
              >
                NO CONTEXT ROT
              </div>
            </div>
          )}

          {/* Top status badge: YELLOW THRESHOLD above Shift 1 */}
          <div
            style={{
              position: "absolute",
              left: SHIFT1_X,
              top: 252,
              transform: "translate(-50%, -50%)",
              zIndex: 20,
            }}
          >
            <KineticBadge
              text="YELLOW THRESHOLD"
              color={COLORS.amber}
              enterFrame={180}
              exitFrame={895}
              size="sm"
            />
          </div>

          {/* Top status badge: 100% STATE INTACT above Shift 2 */}
          <div
            style={{
              position: "absolute",
              left: SHIFT2_X,
              top: 252,
              transform: "translate(-50%, -50%)",
              zIndex: 20,
            }}
          >
            <KineticBadge
              text="100% STATE INTACT"
              color={COLORS.emerald}
              enterFrame={1028}
              size="sm"
            />
          </div>

          {/* Shift 1 Node & ContextMeter (dim smoothly when archived) */}
          <div style={{ opacity: shift1Dim, position: "relative", zIndex: 10 }}>
            <GlowingNode
              x={SHIFT1_X}
              y={NODE_Y}
              tier="L2"
              label="SHIFT 1 · L2"
              sublabel={isThreshold ? `THRESHOLD ${Math.round(shift1Context)}%` : `ACTIVE ${Math.round(shift1Context)}%`}
              size={132}
              color={COLORS.cyanGlow}
              enterFrame={0}
              pulse={frame < 920}
              contextPct={shift1Context}
            />

            <ContextMeter
              value={shift1Context}
              width={380}
              label="SHIFT 1 CONTEXT"
              style={{
                position: "absolute",
                left: 270,
                top: 592,
              }}
            />
          </div>

          {/* Shift 1 CodeCard (fades out cleanly before archive capsule locks) */}
          {shift1CardExit > 0.01 && (
            <div
              style={{
                position: "absolute",
                left: 280,
                top: 668,
                opacity: shift1CardExit,
                zIndex: 10,
              }}
            >
              <CodeCard
                title="shift_1_worker.ts"
                subtitle="L2 · ACTIVE"
                badge={isThreshold ? "THRESHOLD" : "ACTIVE"}
                badgeColor={isThreshold ? COLORS.amber : COLORS.cyanGlow}
                accentColor={isThreshold ? COLORS.amber : COLORS.cyanGlow}
                width={360}
                enterFrame={18}
                lines={s1Lines}
              />
            </div>
          )}

          {/* Shift 2 Fresh Sibling Node & ContextMeter */}
          <GlowingNode
            x={SHIFT2_X}
            y={NODE_Y}
            tier="L2"
            label="SHIFT 2 · L2"
            sublabel={shift2Sublabel}
            size={132}
            color={COLORS.emerald}
            enterFrame={610}
            pulse={true}
            contextPct={shift2Context}
            style={{ zIndex: 12 }}
          />

          <ContextMeter
            value={shift2Context}
            width={380}
            label="SHIFT 2 CONTEXT"
            style={{
              position: "absolute",
              left: 1270,
              top: 592,
              opacity: shift2MeterOpacity,
              zIndex: 12,
            }}
          />

          {/* Shift 2 Phase 4 High-Speed CodeCard */}
          {frame >= 1255 && (
            <div
              style={{
                position: "absolute",
                left: 1280,
                top: 668,
                zIndex: 12,
              }}
            >
              <CodeCard
                title="shift_2_worker.ts"
                subtitle="L2 · VERIFIED"
                badge="FULL SPEED"
                badgeColor={COLORS.emerald}
                accentColor={COLORS.emerald}
                width={360}
                enterFrame={1260}
                lines={s2Lines}
              />
            </div>
          )}

          {/* Handoff Crystal (Phase 2 spawn at 960,412 -> Phase 3 glide to 1460,412) */}
          {crystalVisible && (
            <div
              style={{
                position: "absolute",
                left: crystalX,
                top: crystalY,
                width: 140,
                height: 140,
                transform: `translate(-50%, -50%) scale(${crystalScale.toFixed(4)})`,
                opacity: crystalOpacity,
                pointerEvents: "none",
                zIndex: 18,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {/* Soft radial backing glow (no CSS blur filter) */}
              <div
                style={{
                  position: "absolute",
                  inset: -26,
                  borderRadius: "50%",
                  backgroundImage: `radial-gradient(circle, ${withAlpha(
                    COLORS.violet,
                    0.34
                  )} 0%, ${withAlpha(COLORS.cyanGlow, 0.22)} 40%, transparent 72%)`,
                }}
              />

              <svg
                width={140}
                height={140}
                viewBox="-70 -70 140 140"
                style={{ overflow: "visible" }}
              >
                <defs>
                  <linearGradient
                    id="act4-crystal-left"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor={COLORS.violetGlow} />
                    <stop offset="100%" stopColor={COLORS.violet} />
                  </linearGradient>
                  <linearGradient
                    id="act4-crystal-right"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor={COLORS.cyanGlow} />
                    <stop offset="100%" stopColor={COLORS.cyan} />
                  </linearGradient>
                  <linearGradient
                    id="act4-crystal-core"
                    x1="0%"
                    y1="0%"
                    x2="0%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.95} />
                    <stop offset="55%" stopColor={COLORS.cyanGlow} stopOpacity={0.55} />
                    <stop offset="100%" stopColor={COLORS.violet} stopOpacity={0.85} />
                  </linearGradient>
                </defs>

                {/* Rotating dashed outer orbital ring */}
                <circle
                  cx={0}
                  cy={0}
                  r={54}
                  fill="none"
                  stroke={withAlpha(COLORS.cyanGlow, 0.55)}
                  strokeWidth={1.5}
                  strokeDasharray="7 7"
                  transform={`rotate(${crystalOrbitDeg.toFixed(2)})`}
                />
                <circle
                  cx={0}
                  cy={0}
                  r={46}
                  fill="none"
                  stroke={withAlpha(COLORS.violetGlow, 0.3)}
                  strokeWidth={1}
                />

                {/* Crystal body facets */}
                {/* Top-left facet */}
                <polygon
                  points="0,-38 -28,-4 0,6"
                  fill="url(#act4-crystal-left)"
                  fillOpacity={0.92}
                />
                {/* Top-right facet */}
                <polygon
                  points="0,-38 28,-4 0,6"
                  fill="url(#act4-crystal-right)"
                  fillOpacity={0.95}
                />
                {/* Bottom-left facet */}
                <polygon
                  points="-28,-4 0,40 0,6"
                  fill={COLORS.violet}
                  fillOpacity={0.82}
                />
                {/* Bottom-right facet */}
                <polygon
                  points="28,-4 0,40 0,6"
                  fill={COLORS.cyan}
                  fillOpacity={0.88}
                />
                {/* Specular inner core diamond */}
                <polygon
                  points="0,-24 -12,-3 0,20 12,-3"
                  fill="url(#act4-crystal-core)"
                />
                {/* Crisp facet wireframe lines */}
                <polygon
                  points="0,-38 28,-4 0,40 -28,-4"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity={0.75}
                  strokeWidth={1.4}
                  strokeLinejoin="round"
                />
                <line
                  x1={-28}
                  y1={-4}
                  x2={28}
                  y2={-4}
                  stroke="#FFFFFF"
                  strokeOpacity={0.55}
                  strokeWidth={1}
                />
                <line
                  x1={0}
                  y1={-38}
                  x2={0}
                  y2={40}
                  stroke="#FFFFFF"
                  strokeOpacity={0.45}
                  strokeWidth={1}
                />
              </svg>
            </div>
          )}

          {/* Crystal Label cleanly beneath crystal at y=492 */}
          {crystalLabelOpacity > 0.01 && (
            <div
              style={{
                position: "absolute",
                left: CRYSTAL_SPAWN_X,
                top: 492,
                transform: "translate(-50%, -50%)",
                fontFamily: FONTS.mono,
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: COLORS.textPrimary,
                textShadow: `0 0 14px ${withAlpha(COLORS.cyanGlow, 0.55)}`,
                whiteSpace: "nowrap",
                opacity: crystalLabelOpacity,
                pointerEvents: "none",
                zIndex: 17,
              }}
            >
              SHIFT_HANDOFF + PCP
            </div>
          )}

          {/* 3 Compact Structured State Pills centered at x=960, top=540 */}
          <div
            style={{
              position: "absolute",
              left: CRYSTAL_SPAWN_X,
              top: 540,
              transform: "translateX(-50%)",
              display: "flex",
              alignItems: "center",
              gap: 10,
              zIndex: 17,
              pointerEvents: "none",
            }}
          >
            {STATE_PILLS.map((pill) => {
              const enterP = spring({
                frame: Math.max(0, frame - pill.enterFrame),
                fps,
                config: SPRING_SNAPPY,
              });
              const tuckP = interpolate(frame, [840, 880], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              });
              const opacity =
                frame < pill.enterFrame
                  ? 0
                  : interpolate(enterP, [0, 0.4, 1], [0, 0.9, 1], {
                      extrapolateLeft: "clamp",
                      extrapolateRight: "clamp",
                    }) *
                    (1 - tuckP);
              const scale =
                interpolate(enterP, [0, 1], [0.78, 1]) *
                interpolate(tuckP, [0, 1], [1, 0.72]);
              const translateY =
                interpolate(enterP, [0, 1], [12, 0]) - tuckP * 24;

              if (opacity <= 0.01) {
                return null;
              }

              return (
                <div
                  key={pill.id}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "6px 11px",
                    borderRadius: 999,
                    backgroundColor: COLORS.bgGlass,
                    border: `1px solid ${withAlpha(pill.color, 0.65)}`,
                    boxShadow: `0 0 14px ${withAlpha(pill.color, 0.25)}`,
                    fontFamily: FONTS.mono,
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    color: COLORS.textPrimary,
                    whiteSpace: "nowrap",
                    opacity,
                    transform: `translateY(${translateY.toFixed(2)}px) scale(${scale.toFixed(4)})`,
                  }}
                >
                  {renderPillIcon(pill.id, pill.color)}
                  <span>{pill.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Phase 4 Bottom Hero Callout */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: 892,
            transform: "translate(-50%, -50%)",
            zIndex: 25,
          }}
        >
          <KineticBadge
            text="ZERO CONTEXT ROT · LOSSLESS HANDOFF"
            color={COLORS.emerald}
            enterFrame={1265}
            size="lg"
          />
        </div>

        {/* Crisp Mono Sub-Metric Chip */}
        {metricChipOpacity > 0.01 && (
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: 952,
              transform: `translate(-50%, -50%) translateY(${metricChipY.toFixed(2)}px)`,
              padding: "5px 14px",
              borderRadius: 999,
              backgroundColor: withAlpha(COLORS.bgElevated, 0.8),
              border: `1px solid ${withAlpha(COLORS.emerald, 0.35)}`,
              fontFamily: FONTS.mono,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.14em",
              color: COLORS.textSecondary,
              whiteSpace: "nowrap",
              opacity: metricChipOpacity,
              zIndex: 25,
            }}
          >
            0 COPY-PASTE · 100% PCP FIDELITY
          </div>
        )}
      </SceneFade>
    </ObsidianCanvas>
  );
};
