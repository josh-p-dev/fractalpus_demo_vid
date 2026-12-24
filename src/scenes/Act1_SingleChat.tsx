import React from "react";
import {
  AbsoluteFill,
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  CodeCard,
  type CodeLine,
  ContextMeter,
  KineticBadge,
  ObsidianCanvas,
  SceneFade,
} from "../components";
import {
  COLORS,
  FONTS,
  SHADOWS,
  SPRING_FLUID,
  SPRING_SNAPPY,
} from "../theme/tokens";
import {
  ACTS,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "../types/storyboard";

const clamp = (n: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, n));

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

interface QueueTask {
  id: string;
  file: string;
  start: number;
  end: number;
  tag: string;
}

const QUEUE_TASKS: QueueTask[] = [
  { id: "01", file: "auth.ts", start: 0, end: 220, tag: "TOKEN" },
  { id: "02", file: "api.ts", start: 220, end: 420, tag: "ROUTES" },
  { id: "03", file: "ui.tsx", start: 420, end: 620, tag: "LAYOUT" },
  { id: "04", file: "db.ts", start: 620, end: 820, tag: "SCHEMA" },
  { id: "05", file: "tests.ts", start: 820, end: 1020, tag: "SPECS" },
  { id: "06", file: "docs.md", start: 1020, end: 1260, tag: "NOTES" },
];

interface StackedCardSpec {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  enterFrame: number;
  left: number;
  top: number;
  rotThreshold: number;
  lines: CodeLine[];
  baseRot: number;
  driftDir: number;
}

const CODE_CARDS: StackedCardSpec[] = [
  {
    id: "auth",
    title: "auth.ts",
    subtitle: "session",
    badge: "CONTEXT +14%",
    enterFrame: 70,
    left: 1336,
    top: 196,
    rotThreshold: 880,
    baseRot: -0.6,
    driftDir: -1,
    lines: [
      { widthPct: 58, indent: 0, color: COLORS.emerald },
      { widthPct: 82, indent: 1, color: COLORS.cyan },
      { widthPct: 46, indent: 1, color: COLORS.textSecondary },
      { widthPct: 70, indent: 2, color: COLORS.emerald },
    ],
  },
  {
    id: "api",
    title: "api.ts",
    subtitle: "handler",
    badge: "LOADED",
    enterFrame: 270,
    left: 1510,
    top: 326,
    rotThreshold: 930,
    baseRot: 0.7,
    driftDir: 1,
    lines: [
      { widthPct: 44, indent: 0, color: COLORS.cyanGlow },
      { widthPct: 76, indent: 1, color: COLORS.amber },
      { widthPct: 62, indent: 2, color: COLORS.textSecondary },
      { widthPct: 40, indent: 1, color: COLORS.cyan },
    ],
  },
  {
    id: "ui",
    title: "ui.tsx",
    subtitle: "views",
    badge: "CONTEXT +18%",
    enterFrame: 470,
    left: 1344,
    top: 476,
    rotThreshold: 980,
    baseRot: -0.4,
    driftDir: -1,
    lines: [
      { widthPct: 66, indent: 0, color: COLORS.amber },
      { widthPct: 52, indent: 1, color: COLORS.cyan },
      { widthPct: 86, indent: 2, color: COLORS.textSecondary },
      { widthPct: 38, indent: 1, color: COLORS.amber },
    ],
  },
  {
    id: "db",
    title: "db.ts",
    subtitle: "queries",
    badge: "LOADED",
    enterFrame: 670,
    left: 1506,
    top: 626,
    rotThreshold: 1030,
    baseRot: 0.5,
    driftDir: 1,
    lines: [
      { widthPct: 74, indent: 0, color: COLORS.amber },
      { widthPct: 48, indent: 1, color: COLORS.crimson },
      { widthPct: 80, indent: 1, color: COLORS.textSecondary },
      { widthPct: 54, indent: 2, color: COLORS.amber },
    ],
  },
  {
    id: "tests",
    title: "tests.ts",
    subtitle: "suite",
    badge: "OVERLOAD",
    enterFrame: 860,
    left: 1336,
    top: 766,
    rotThreshold: 1080,
    baseRot: -0.8,
    driftDir: -1,
    lines: [
      { widthPct: 50, indent: 0, color: COLORS.crimson },
      { widthPct: 84, indent: 1, color: COLORS.amber },
      { widthPct: 42, indent: 2, color: COLORS.crimson },
      { widthPct: 68, indent: 1, color: COLORS.textMuted },
    ],
  },
];

// Deterministic geometry constants (1920x1080 canvas)
const CENTER_X = VIDEO_WIDTH / 2; // 960
const CENTER_Y = VIDEO_HEIGHT / 2; // 540

const QUEUE_LEFT = 96;
const QUEUE_TOP = 256;
const QUEUE_HEADER_H = 34;
const QUEUE_WIDTH = 320;
const PILL_HEIGHT = 70;
const PILL_GAP = 14;

const GATE_X = 526;
const GATE_Y = CENTER_Y;

const CHAT_WIDTH = 640;
const CHAT_HEIGHT = 492;
const CHAT_LEFT = CENTER_X - CHAT_WIDTH / 2; // 640
const CHAT_TOP = CENTER_Y - CHAT_HEIGHT / 2; // 294

const CARD_WIDTH = 310;
const CARD_HEIGHT = 150;

const FRACTURE_RAYS = Array.from({ length: 12 }, (_, i) => {
  const baseAngle = (i / 12) * Math.PI * 2 + (i % 2 === 0 ? 0.08 : -0.11);
  const length = 340 + ((i * 137) % 360);
  const pts: string[] = [`M ${CENTER_X} ${CENTER_Y}`];
  const segments = 5;
  for (let s = 1; s <= segments; s++) {
    const frac = s / segments;
    const perpJitter = Math.sin(i * 4.3 + s * 2.9) * (14 + frac * 34);
    const r = length * frac;
    const x =
      CENTER_X +
      Math.cos(baseAngle) * r -
      Math.sin(baseAngle) * perpJitter;
    const y =
      CENTER_Y +
      Math.sin(baseAngle) * r +
      Math.cos(baseAngle) * perpJitter;
    pts.push(`L ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return {
    d: pts.join(" "),
    delay: (i % 4) * 5,
    width: i % 3 === 0 ? 2.6 : 1.6,
  };
});

const getPillCenterY = (index: number): number =>
  QUEUE_TOP + QUEUE_HEADER_H + index * (PILL_HEIGHT + PILL_GAP) + PILL_HEIGHT / 2;

const evalCubicBezier = (
  t: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number]
): [number, number] => {
  const u = 1 - t;
  const x =
    u * u * u * p0[0] +
    3 * u * u * t * p1[0] +
    3 * u * t * t * p2[0] +
    t * t * t * p3[0];
  const y =
    u * u * u * p0[1] +
    3 * u * u * t * p1[1] +
    3 * u * t * t * p2[1] +
    t * t * t * p3[1];
  return [x, y];
};

export const Act1_SingleChat: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const CLAMP = {
    extrapolateLeft: "clamp" as const,
    extrapolateRight: "clamp" as const,
  };

  // Context window fill percentage across beats 1 -> 2 -> 3 -> 4
  const contextPct = interpolate(
    frame,
    [0, 300, 620, 900, 1080, 1280, 1500],
    [18, 35, 62, 78, 86, 96, 99],
    CLAMP
  );

  // Canvas ambient glow transitions: emerald -> amber -> crimson -> violet seed
  const canvasAccent = interpolateColors(
    frame,
    [0, 340, 860, 1240, 1400, 1500],
    [
      COLORS.emerald,
      COLORS.emerald,
      COLORS.amber,
      COLORS.crimson,
      COLORS.violet,
      COLORS.violetGlow,
    ]
  );

  const gridOpacity = interpolate(
    frame,
    [0, 900, 1280, 1460],
    [0.14, 0.17, 0.22, 0.1],
    CLAMP
  );

  // Overload & fracture drivers
  const overloadT = interpolate(frame, [900, 1220], [0, 1], CLAMP);
  const fractureT = interpolate(frame, [1320, 1445], [0, 1], CLAMP);
  const collapseFade = interpolate(frame, [1320, 1435], [1, 0], CLAMP);
  const collapseScale = interpolate(frame, [1320, 1450], [1, 0.88], CLAMP);

  // Active serial task
  const activeIdxRaw = QUEUE_TASKS.findIndex(
    (t) => frame >= t.start && frame < t.end
  );
  const activeIdx =
    activeIdxRaw !== -1
      ? activeIdxRaw
      : frame >= QUEUE_TASKS[QUEUE_TASKS.length - 1].end
        ? QUEUE_TASKS.length - 1
        : 0;
  const activeTask = QUEUE_TASKS[activeIdx];

  // Pressure hex color (safe for KineticBadge / CodeCard hex alpha suffixes)
  const pressureHex =
    frame >= 880
      ? COLORS.crimson
      : frame >= 480
        ? COLORS.amber
        : COLORS.emerald;

  // Dynamic rgba accent for smooth transitions
  const laneActiveColor = interpolateColors(
    frame,
    [0, 480, 900, 1320],
    [COLORS.emerald, COLORS.amber, COLORS.crimson, COLORS.violet]
  );

  // Single traveling pulse along the active lane into the chat window
  const taskDuration = Math.max(1, activeTask.end - activeTask.start);
  const localTaskT = clamp((frame - activeTask.start) / taskDuration, 0, 1);
  // Two smooth trips per task window so serial traffic feels alive yet slow
  const pulseCycle = (localTaskT * 2) % 1;
  const pillY = getPillCenterY(activeIdx);
  const startX = QUEUE_LEFT + QUEUE_WIDTH;
  let pulseX = GATE_X;
  let pulseY = GATE_Y;
  if (pulseCycle < 0.56) {
    const u = pulseCycle / 0.56;
    [pulseX, pulseY] = evalCubicBezier(
      u,
      [startX, pillY],
      [startX + 54, pillY],
      [GATE_X - 48, GATE_Y],
      [GATE_X, GATE_Y]
    );
  } else {
    const u = (pulseCycle - 0.56) / 0.44;
    pulseX = interpolate(u, [0, 1], [GATE_X, CHAT_LEFT], CLAMP);
    pulseY = GATE_Y;
  }

  // Deterministic clock / drag spinner
  const elapsedSec = Math.min(25.0, frame / VIDEO_FPS).toFixed(1);
  const spinnerAngle = frame * interpolate(frame, [0, 900, 1320], [3.6, 1.9, 1.1], CLAMP);
  const spinnerArcDash = 78 + 38 * Math.sin(frame * 0.06);

  // Monolith chat window deterministic vibration during Beat 3
  const chatShakeX =
    overloadT > 0
      ? Math.sin(frame * 2.1) * 3.8 * overloadT * (1 - fractureT * 0.5)
      : 0;
  const chatShakeY =
    overloadT > 0
      ? Math.cos(frame * 2.7) * 2.2 * overloadT * (1 - fractureT * 0.5)
      : 0;
  const chatBorderColor = interpolateColors(
    frame,
    [0, 520, 900, 1320, 1440],
    [
      withAlpha(COLORS.emerald, 0.34),
      withAlpha(COLORS.amber, 0.46),
      withAlpha(COLORS.crimson, 0.72),
      withAlpha(COLORS.crimson, 0.9),
      withAlpha(COLORS.violetGlow, 0.55),
    ]
  );

  const chatEnter = spring({
    frame: Math.max(0, frame - 4),
    fps,
    config: SPRING_FLUID,
  });

  // Violet Core Seed bloom (frames 1335 -> 1500) — stays luminous at frame 1500
  const seedProgress = spring({
    frame: Math.max(0, frame - 1340),
    fps,
    config: SPRING_FLUID,
  });
  const seedOpacity = interpolate(frame, [1332, 1372, 1500], [0, 0.95, 1], CLAMP);
  const seedPulse = 0.92 + 0.08 * Math.sin(frame * 0.16);
  const coreRadius = interpolate(seedProgress, [0, 1], [6, 56], CLAMP) * seedPulse;
  const ring1Radius = interpolate(seedProgress, [0, 1], [10, 126], CLAMP) * (0.96 + 0.04 * Math.sin(frame * 0.11));
  const ring2Radius = interpolate(seedProgress, [0, 1], [12, 210], CLAMP) * (0.97 + 0.03 * Math.cos(frame * 0.08));

  return (
    <ObsidianCanvas
      accentColor={canvasAccent}
      gridOpacity={gridOpacity}
      showVignette
    >
      {/* Main Act 1 choreography wrapped in SceneFade */}
      <SceneFade
        durationInFrames={ACTS.act1.durationInFrames}
        fadeInFrames={18}
        fadeOutFrames={20}
      >
        {/* Top-center KineticBadge swaps — strictly disjoint enter/exit windows */}
        <div
          style={{
            position: "absolute",
            top: 64,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
            zIndex: 20,
          }}
        >
          <KineticBadge
            text="1 CHAT · SERIAL"
            color={COLORS.emerald}
            enterFrame={6}
            exitFrame={884}
            size="lg"
            dot
          />
        </div>
        <div
          style={{
            position: "absolute",
            top: 64,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
            zIndex: 20,
          }}
        >
          <KineticBadge
            text={`CONTEXT ${Math.round(contextPct)}%`}
            color={COLORS.crimson}
            enterFrame={900}
            exitFrame={1084}
            size="lg"
            dot
          />
        </div>
        <div
          style={{
            position: "absolute",
            top: 64,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
            zIndex: 20,
          }}
        >
          <KineticBadge
            text="CONTEXT ROT"
            color={COLORS.crimson}
            enterFrame={1100}
            exitFrame={1324}
            size="lg"
            dot
          />
        </div>

        {/* Collapsing monolith wrapper (Queue + Lanes + Chat + CodeCards) */}
        <AbsoluteFill
          style={{
            opacity: collapseFade,
            transform: `scale(${collapseScale.toFixed(4)})`,
            transformOrigin: `${CENTER_X}px ${CENTER_Y}px`,
          }}
        >
          {/* SVG Serial Lane Connectors, Gate & Slow Clock Spinner */}
          <svg
            width={VIDEO_WIDTH}
            height={VIDEO_HEIGHT}
            viewBox={`0 0 ${VIDEO_WIDTH} ${VIDEO_HEIGHT}`}
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              zIndex: 4,
            }}
          >
            <defs>
              <filter id="act1-glow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* 6 Queue -> Gate lanes */}
            {QUEUE_TASKS.map((task, i) => {
              const y = getPillCenterY(i);
              const isActive = i === activeIdx;
              const d = `M ${startX} ${y} C ${startX + 54} ${y}, ${GATE_X - 48} ${GATE_Y}, ${GATE_X} ${GATE_Y}`;
              return (
                <path
                  key={task.id}
                  d={d}
                  fill="none"
                  stroke={
                    isActive
                      ? laneActiveColor
                      : withAlpha(COLORS.textMuted, 0.25)
                  }
                  strokeWidth={isActive ? 2.6 : 1.2}
                  strokeDasharray={isActive ? undefined : "5 6"}
                  opacity={isActive ? 0.95 : 0.55}
                />
              );
            })}

            {/* Gate -> Chat single serial pipe */}
            <line
              x1={GATE_X}
              y1={GATE_Y}
              x2={CHAT_LEFT}
              y2={GATE_Y}
              stroke={laneActiveColor}
              strokeWidth={3}
              opacity={0.9}
              filter="url(#act1-glow)"
            />

            {/* Serial gate bar */}
            <rect
              x={GATE_X - 4}
              y={GATE_Y - 72}
              width={8}
              height={144}
              rx={4}
              fill={withAlpha(laneActiveColor, 0.22)}
              stroke={laneActiveColor}
              strokeWidth={1.6}
            />
            <circle
              cx={GATE_X}
              cy={GATE_Y}
              r={9}
              fill={COLORS.bgElevated}
              stroke={laneActiveColor}
              strokeWidth={2}
            />

            {/* Single traveling pulse carrying 1 task at a time */}
            <circle
              cx={pulseX}
              cy={pulseY}
              r={10}
              fill={withAlpha(laneActiveColor, 0.28)}
            />
            <circle
              cx={pulseX}
              cy={pulseY}
              r={5}
              fill="#FFFFFF"
              filter="url(#act1-glow)"
            />

            {/* Deterministic slow-spinner / clock ring under serial gate */}
            <g transform={`translate(${GATE_X}, 688)`}>
              <circle
                cx={0}
                cy={0}
                r={38}
                fill={withAlpha(COLORS.bgElevated, 0.72)}
                stroke={withAlpha(COLORS.textMuted, 0.28)}
                strokeWidth={1.5}
              />
              {Array.from({ length: 12 }, (_, t) => {
                const a = (t / 12) * Math.PI * 2;
                const x1 = Math.cos(a) * 30;
                const y1 = Math.sin(a) * 30;
                const x2 = Math.cos(a) * 35;
                const y2 = Math.sin(a) * 35;
                return (
                  <line
                    key={t}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={withAlpha(COLORS.textSecondary, 0.38)}
                    strokeWidth={1.2}
                  />
                );
              })}
              <circle
                cx={0}
                cy={0}
                r={32}
                fill="none"
                stroke={laneActiveColor}
                strokeWidth={3}
                strokeLinecap="round"
                strokeDasharray={`${spinnerArcDash} 220`}
                transform={`rotate(${spinnerAngle.toFixed(2)})`}
                filter="url(#act1-glow)"
              />
              <text
                x={0}
                y={5}
                textAnchor="middle"
                fill={COLORS.textPrimary}
                fontFamily={FONTS.mono}
                fontSize={13}
                fontWeight={700}
              >
                {elapsedSec}s
              </text>
            </g>
          </svg>

          {/* Serial Gate label */}
          <div
            style={{
              position: "absolute",
              left: GATE_X - 42,
              top: GATE_Y - 102,
              width: 84,
              textAlign: "center",
              fontFamily: FONTS.mono,
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: laneActiveColor,
              backgroundColor: COLORS.bgGlass,
              border: `1px solid ${withAlpha(laneActiveColor, 0.45)}`,
              borderRadius: 999,
              padding: "3px 8px",
              boxSizing: "border-box",
              zIndex: 8,
            }}
          >
            1 SLOT
          </div>

          {/* Left Queue Column: 6 stacked serial tasks */}
          <div
            style={{
              position: "absolute",
              left: QUEUE_LEFT,
              top: QUEUE_TOP,
              width: QUEUE_WIDTH,
              display: "flex",
              flexDirection: "column",
              zIndex: 6,
            }}
          >
            <div
              style={{
                height: QUEUE_HEADER_H,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 4px",
                fontFamily: FONTS.mono,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: COLORS.textSecondary,
              }}
            >
              <span>TASK QUEUE</span>
              <span style={{ color: COLORS.textMuted }}>6 SERIAL</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: PILL_GAP }}>
              {QUEUE_TASKS.map((task, idx) => {
                const enterP = spring({
                  frame: Math.max(0, frame - (4 + idx * 5)),
                  fps,
                  config: SPRING_SNAPPY,
                });

                const isActive = idx === activeIdx && frame < 1320;
                const isDone = frame >= task.end;
                const isStale = isDone && frame >= 900;
                const isStalled = frame >= 1020 && idx >= 4;

                let statusLabel = "QUEUED";
                let accentHex: string = COLORS.textMuted;
                if (isActive && !isStalled) {
                  statusLabel = "ACTIVE";
                  accentHex = pressureHex;
                } else if (isStalled) {
                  statusLabel = isActive ? "STALLED" : "BLOCKED";
                  accentHex = COLORS.crimson;
                } else if (isStale) {
                  statusLabel = "STALE";
                  accentHex = COLORS.amber;
                } else if (isDone) {
                  statusLabel = "DONE";
                  accentHex = COLORS.emerald;
                }

                const jitterX =
                  overloadT > 0 && (isStale || isStalled)
                    ? Math.sin(frame * 1.7 + idx * 2.1) * 2.2 * overloadT
                    : 0;

                return (
                  <div
                    key={task.id}
                    style={{
                      height: PILL_HEIGHT,
                      borderRadius: 12,
                      padding: "0 16px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      backgroundColor: isActive
                        ? withAlpha(COLORS.bgElevated, 0.92)
                        : withAlpha(COLORS.bgElevated, 0.68),
                      backdropFilter: "blur(10px)",
                      border: `1px solid ${
                        isActive
                          ? withAlpha(accentHex, 0.68)
                          : isStale || isStalled
                            ? withAlpha(accentHex, 0.42)
                            : COLORS.borderSubtle
                      }`,
                      boxShadow: isActive
                        ? `0 0 22px ${withAlpha(accentHex, 0.25)}`
                        : "none",
                      opacity:
                        interpolate(enterP, [0, 1], [0, 1], CLAMP) *
                        (isDone && !isStale ? 0.62 : 1),
                      transform: `translate(${(interpolate(enterP, [0, 1], [-18, 0], CLAMP) + jitterX).toFixed(2)}px, 0px)`,
                      boxSizing: "border-box",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 12,
                          fontWeight: 700,
                          color: isActive ? accentHex : COLORS.textMuted,
                        }}
                      >
                        {task.id}
                      </span>
                      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        <span
                          style={{
                            fontFamily: FONTS.mono,
                            fontSize: 15,
                            fontWeight: 700,
                            color: isDone && !isStale ? COLORS.textSecondary : COLORS.textPrimary,
                          }}
                        >
                          {task.file}
                        </span>
                        <span
                          style={{
                            fontFamily: FONTS.mono,
                            fontSize: 10,
                            letterSpacing: "0.1em",
                            color: COLORS.textMuted,
                          }}
                        >
                          {task.tag}
                        </span>
                      </div>
                    </div>

                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "4px 9px",
                        borderRadius: 999,
                        backgroundColor: withAlpha(accentHex, 0.14),
                        border: `1px solid ${withAlpha(accentHex, 0.42)}`,
                        fontFamily: FONTS.mono,
                        fontSize: 10,
                        fontWeight: 700,
                        letterSpacing: "0.08em",
                        color: accentHex,
                      }}
                    >
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          backgroundColor: accentHex,
                          opacity: isActive ? 0.65 + 0.35 * Math.sin(frame * 0.25) : 0.85,
                        }}
                      />
                      {statusLabel}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Centered Glassmorphic Monolith Chat Window */}
          <div
            style={{
              position: "absolute",
              left: CHAT_LEFT,
              top: CHAT_TOP,
              width: CHAT_WIDTH,
              height: CHAT_HEIGHT,
              borderRadius: 20,
              backgroundColor: withAlpha(COLORS.bgElevated, 0.84),
              backdropFilter: "blur(18px)",
              border: `1.5px solid ${chatBorderColor}`,
              boxShadow: `${SHADOWS.card}, 0 0 42px ${withAlpha(laneActiveColor, overloadT > 0.2 ? 0.28 : 0.12)}`,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              opacity: interpolate(chatEnter, [0, 1], [0, 1], CLAMP),
              transform: `translate(${chatShakeX.toFixed(2)}px, ${chatShakeY.toFixed(2)}px) scale(${interpolate(chatEnter, [0, 1], [0.95, 1], CLAMP).toFixed(4)})`,
              zIndex: 10,
              boxSizing: "border-box",
            }}
          >
            {/* Window Header Bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "14px 20px",
                borderBottom: `1px solid ${withAlpha(COLORS.textPrimary, 0.08)}`,
                background:
                  "linear-gradient(180deg, rgba(255,255,255,0.04) 0%, transparent 100%)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ display: "flex", gap: 7 }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      backgroundColor: COLORS.crimson,
                      opacity: 0.85,
                    }}
                  />
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      backgroundColor: COLORS.amber,
                      opacity: 0.85,
                    }}
                  />
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: "50%",
                      backgroundColor: COLORS.emerald,
                      opacity: 0.85,
                    }}
                  />
                </div>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 13,
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    color: COLORS.textPrimary,
                  }}
                >
                  MONOLITH CHAT
                </span>
              </div>

              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  color: pressureHex,
                  backgroundColor: withAlpha(pressureHex, 0.14),
                  border: `1px solid ${withAlpha(pressureHex, 0.45)}`,
                  borderRadius: 999,
                  padding: "4px 10px",
                }}
              >
                {overloadT > 0.35 ? "OVERLOAD" : "1 SLOT"}
              </span>
            </div>

            {/* ContextMeter anchored cleanly near the top inside the chat window */}
            <div style={{ padding: "18px 24px 10px" }}>
              <ContextMeter
                value={contextPct}
                width={CHAT_WIDTH - 48}
                height={18}
                label="CONTEXT WINDOW"
                showPercent
                glitchThreshold={80}
              />
            </div>

            {/* Active Serial Slot Strip */}
            <div
              style={{
                margin: "6px 24px 14px",
                padding: "9px 14px",
                borderRadius: 10,
                backgroundColor: withAlpha(laneActiveColor, 0.08),
                border: `1px solid ${withAlpha(laneActiveColor, 0.3)}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                fontFamily: FONTS.mono,
                fontSize: 12,
                letterSpacing: "0.08em",
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  color: COLORS.textPrimary,
                  fontWeight: 700,
                }}
              >
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    backgroundColor: laneActiveColor,
                    boxShadow: `0 0 10px ${laneActiveColor}`,
                    opacity: 0.65 + 0.35 * Math.sin(frame * 0.25),
                  }}
                />
                PROCESSING: {activeTask.file}
              </span>
              <span style={{ color: COLORS.textSecondary }}>
                {activeTask.id}/06
              </span>
            </div>

            {/* Minimal serial message stream (abstract bars, zero prose paragraphs) */}
            <div
              style={{
                position: "relative",
                flex: 1,
                padding: "4px 24px 20px",
                display: "flex",
                flexDirection: "column",
                gap: 11,
                overflow: "hidden",
              }}
            >
              {QUEUE_TASKS.map((t, i) => {
                if (frame < t.start) return null;
                const rowP = spring({
                  frame: Math.max(0, frame - t.start),
                  fps,
                  config: SPRING_SNAPPY,
                });
                const isOld = i < activeIdx;
                const rowRot = isOld && frame >= 900;
                const rowColor = rowRot
                  ? COLORS.crimson
                  : i === activeIdx
                    ? laneActiveColor
                    : COLORS.emerald;
                const rowJitter = rowRot
                  ? Math.sin(frame * 1.9 + i * 1.7) * 4 * overloadT
                  : 0;

                return (
                  <div
                    key={t.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                      padding: "8px 12px",
                      borderRadius: 10,
                      backgroundColor: rowRot
                        ? withAlpha(COLORS.crimson, 0.08)
                        : withAlpha(COLORS.bg, 0.5),
                      border: `1px solid ${withAlpha(rowColor, rowRot ? 0.38 : 0.22)}`,
                      opacity:
                        interpolate(rowP, [0, 1], [0, 1], CLAMP) *
                        (rowRot ? 0.55 + 0.2 * Math.sin(frame * 0.9 + i) : isOld ? 0.68 : 1),
                      transform: `translateX(${rowJitter.toFixed(2)}px)`,
                    }}
                  >
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 11,
                        fontWeight: 700,
                        color: rowColor,
                        width: 68,
                        flexShrink: 0,
                      }}
                    >
                      {t.file}
                    </span>
                    <div
                      style={{
                        flex: 1,
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <div
                        style={{
                          height: 6,
                          width: `${interpolate(rowP, [0, 1], [10, 42 + ((i * 19) % 44)], CLAMP).toFixed(1)}%`,
                          borderRadius: 999,
                          backgroundColor: withAlpha(rowColor, rowRot ? 0.65 : 0.55),
                        }}
                      />
                      <div
                        style={{
                          height: 6,
                          width: `${12 + ((i * 11) % 20)}%`,
                          borderRadius: 999,
                          backgroundColor: withAlpha(COLORS.textMuted, 0.32),
                        }}
                      />
                    </div>
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 10,
                        fontWeight: 700,
                        color: rowRot ? COLORS.crimson : COLORS.textMuted,
                        letterSpacing: "0.08em",
                      }}
                    >
                      {rowRot ? "ROT" : i === activeIdx ? "RUN" : "OK"}
                    </span>
                  </div>
                );
              })}

              {/* Red scanline / interference overlay during Beat 3 */}
              {overloadT > 0 && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    pointerEvents: "none",
                    opacity: overloadT * 0.55,
                    background: `repeating-linear-gradient(
                      0deg,
                      transparent 0px,
                      transparent 6px,
                      ${withAlpha(COLORS.crimson, 0.11)} 6px,
                      ${withAlpha(COLORS.crimson, 0.11)} 8px
                    )`,
                  }}
                />
              )}
              {overloadT > 0 && (
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: `${((frame * 5.5) % 290).toFixed(1)}px`,
                    height: 18,
                    pointerEvents: "none",
                    opacity: overloadT * 0.38,
                    background: `linear-gradient(180deg, transparent, ${withAlpha(COLORS.crimson, 0.55)}, transparent)`,
                  }}
                />
              )}
            </div>
          </div>

          {/* Right-side Staggered CodeCard Accumulation (5 cards) */}
          {CODE_CARDS.map((card, i) => {
            if (frame < card.enterFrame) return null;
            const rotAmount = interpolate(
              frame,
              [card.rotThreshold, card.rotThreshold + 190],
              [0, 1],
              CLAMP
            );
            const isRotting = rotAmount > 0.18;
            const jitterX = isRotting
              ? Math.sin(frame * (1.8 + i * 0.35) + i * 2.4) * 9 * rotAmount
              : 0;
            const jitterY = isRotting
              ? Math.cos(frame * (2.2 + i * 0.28) + i * 1.3) * 5 * rotAmount
              : 0;
            const tilt =
              card.baseRot +
              (isRotting
                ? Math.sin(frame * 0.45 + i * 1.9) * 3.8 * rotAmount +
                  card.driftDir * 2.8 * rotAmount
                : 0);
            const flicker = isRotting
              ? 0.58 + 0.3 * Math.sin(frame * (1.3 + i * 0.2) + i)
              : 1;
            const badgeText =
              rotAmount > 0.55
                ? i % 2 === 0
                  ? "REF LOST"
                  : "STALE"
                : card.badge;
            const badgeColor = isRotting ? COLORS.crimson : pressureHex;

            return (
              <div
                key={card.id}
                style={{
                  position: "absolute",
                  left: card.left,
                  top: card.top,
                  width: CARD_WIDTH,
                  height: CARD_HEIGHT,
                  transform: `translate(${jitterX.toFixed(2)}px, ${jitterY.toFixed(2)}px) rotate(${tilt.toFixed(2)}deg)`,
                  opacity: flicker,
                  zIndex: 7 + i,
                }}
              >
                <CodeCard
                  title={card.title}
                  subtitle={card.subtitle}
                  badge={badgeText}
                  badgeColor={badgeColor}
                  accentColor={badgeColor}
                  lines={card.lines}
                  width={CARD_WIDTH}
                  height={CARD_HEIGHT}
                  enterFrame={card.enterFrame}
                  style={{
                    border: isRotting
                      ? `1px solid ${withAlpha(COLORS.crimson, 0.55 + 0.25 * rotAmount)}`
                      : undefined,
                    boxShadow: isRotting
                      ? `${SHADOWS.card}, 0 0 22px ${withAlpha(COLORS.crimson, 0.3 * rotAmount)}`
                      : undefined,
                  }}
                />
                {isRotting && (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      borderRadius: 14,
                      pointerEvents: "none",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        top: 56 + ((i * 23) % 44),
                        height: 6,
                        backgroundColor: withAlpha(COLORS.crimson, 0.28 * rotAmount),
                        borderTop: `1px solid ${withAlpha(COLORS.crimson, 0.6 * rotAmount)}`,
                        borderBottom: `1px solid ${withAlpha(COLORS.crimson, 0.6 * rotAmount)}`,
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </AbsoluteFill>
      </SceneFade>

      {/* Beat 4 Fracture Lines (radiating from exact center 960, 540) */}
      {frame >= 1318 && (
        <svg
          width={VIDEO_WIDTH}
          height={VIDEO_HEIGHT}
          viewBox={`0 0 ${VIDEO_WIDTH} ${VIDEO_HEIGHT}`}
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            zIndex: 30,
          }}
        >
          <defs>
            <filter id="fracture-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {FRACTURE_RAYS.map((ray, idx) => {
            const drawP = interpolate(
              frame,
              [1320 + ray.delay, 1385 + ray.delay],
              [0, 1],
              CLAMP
            );
            const rayFade = interpolate(frame, [1410, 1495], [1, 0.14], CLAMP);
            const strokeColor = interpolateColors(
              frame,
              [1320, 1375, 1445],
              [COLORS.crimson, COLORS.violet, COLORS.violetGlow]
            );
            return (
              <path
                key={idx}
                d={ray.d}
                pathLength={1}
                strokeDasharray="1"
                strokeDashoffset={1 - drawP}
                fill="none"
                stroke={strokeColor}
                strokeWidth={ray.width}
                strokeLinecap="round"
                opacity={drawP * rayFade}
                filter="url(#fracture-glow)"
              />
            );
          })}
        </svg>
      )}

      {/* Beat 4 Luminous Violet Core Seed at exact (960, 540) — stays luminous at frame 1500 for Act 2 */}
      {frame >= 1330 && (
        <svg
          width={VIDEO_WIDTH}
          height={VIDEO_HEIGHT}
          viewBox={`0 0 ${VIDEO_WIDTH} ${VIDEO_HEIGHT}`}
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            opacity: seedOpacity,
            zIndex: 35,
          }}
        >
          <defs>
            <radialGradient id="act1-violet-bloom" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
              <stop offset="22%" stopColor={COLORS.violetGlow} stopOpacity="0.9" />
              <stop offset="52%" stopColor={COLORS.violet} stopOpacity="0.48" />
              <stop offset="100%" stopColor={COLORS.violet} stopOpacity="0" />
            </radialGradient>
            <filter id="seed-glow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="14" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Outer radial atmosphere bloom */}
          <circle
            cx={CENTER_X}
            cy={CENTER_Y}
            r={ring2Radius * 1.45}
            fill="url(#act1-violet-bloom)"
            opacity={0.42}
          />

          {/* Concentric pulsing glow rings */}
          <circle
            cx={CENTER_X}
            cy={CENTER_Y}
            r={ring2Radius}
            fill="none"
            stroke={withAlpha(COLORS.violetGlow, 0.34)}
            strokeWidth={1.6}
            strokeDasharray="10 8"
          />
          <circle
            cx={CENTER_X}
            cy={CENTER_Y}
            r={ring1Radius}
            fill="none"
            stroke={withAlpha(COLORS.violet, 0.58)}
            strokeWidth={2.2}
          />

          {/* Crisp luminous L0 core seed */}
          <circle
            cx={CENTER_X}
            cy={CENTER_Y}
            r={coreRadius}
            fill="url(#act1-violet-bloom)"
            filter="url(#seed-glow)"
          />
          <circle
            cx={CENTER_X}
            cy={CENTER_Y}
            r={coreRadius * 0.28}
            fill="#FFFFFF"
          />

          {/* 8 deterministic orbiting spark dots */}
          {Array.from({ length: 8 }, (_, s) => {
            const angle = (s / 8) * Math.PI * 2 + frame * (0.025 + (s % 2) * 0.012);
            const orbitR = s % 2 === 0 ? ring1Radius : ring2Radius;
            const sx = CENTER_X + Math.cos(angle) * orbitR;
            const sy = CENTER_Y + Math.sin(angle) * orbitR * (s % 2 === 0 ? 1 : 0.72);
            return (
              <circle
                key={s}
                cx={sx}
                cy={sy}
                r={s % 2 === 0 ? 3.8 : 2.6}
                fill={s % 2 === 0 ? COLORS.violetGlow : COLORS.cyanGlow}
                opacity={0.85}
                filter="url(#seed-glow)"
              />
            );
          })}
        </svg>
      )}
    </ObsidianCanvas>
  );
};
