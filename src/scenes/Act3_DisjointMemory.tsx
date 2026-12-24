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
} from "../theme/tokens";
import { ACTS, VIDEO_HEIGHT, VIDEO_WIDTH } from "../types/storyboard";

const ACT_DURATION = ACTS.act3.durationInFrames; // 1800 frames (30s @ 60fps)

const clampOptions = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

/**
 * Safely applies alpha to either #rrggbb hex strings or rgb()/rgba() strings
 * (e.g., values returned by Remotion's interpolateColors).
 */
function withAlpha(color: string, alpha: number): string {
  const a = Math.max(0, Math.min(1, alpha));
  const trimmed = color.trim();

  if (trimmed.startsWith("#")) {
    let hex = trimmed.slice(1);
    if (hex.length === 3) {
      hex = hex
        .split("")
        .map((c) => c + c)
        .join("");
    }
    const r = parseInt(hex.slice(0, 2), 16);
    const g = parseInt(hex.slice(2, 4), 16);
    const b = parseInt(hex.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
      return `rgba(255, 255, 255, ${a.toFixed(3)})`;
    }
    return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
  }

  const rgbMatch = trimmed.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*[\d.]+)?\s*\)$/i
  );
  if (rgbMatch) {
    const r = Math.round(parseFloat(rgbMatch[1]));
    const g = Math.round(parseFloat(rgbMatch[2]));
    const b = Math.round(parseFloat(rgbMatch[3]));
    return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
  }

  return trimmed;
}

interface LaneSpec {
  id: string;
  issueNum: string;
  title: string;
  glob: string;
  branch: string;
  prNum: string;
  commitHash: string;
  color: string;
  y: number;
  startFrame: number; // Ticket READY -> IN PROGRESS
  buildStart: number; // Worktree build ramp start
  buildEnd: number; // Worktree build ramp end
  mergeFrame: number; // PR arrives at main & ticket flips DONE
  codeSegments: readonly (readonly { w: number; tone: "accent" | "muted" | "bright" }[])[];
}

const LANE_HEIGHT = 136;
const CARD_HEIGHT = 124;

// Horizontal column anchors (safe margins: x 64..1856, y 64..1016)
const BOARD_LEFT = 72;
const BOARD_WIDTH = 396;
const BOARD_RIGHT = BOARD_LEFT + BOARD_WIDTH; // 468
const BOARD_TOP = 152;
const BOARD_HEIGHT = 744; // bottom = 896

const LANE_LEFT = 528;
const LANE_WIDTH = 864;
const LANE_RIGHT = LANE_LEFT + LANE_WIDTH; // 1392

const RAIL_X = 1524;
const RAIL_TOP = 196;
const RAIL_BOTTOM = 875;
const PR_CARD_LEFT = 1554;
const PR_CARD_WIDTH = 286; // right = 1840

const LANES: readonly LaneSpec[] = [
  {
    id: "core",
    issueNum: "#2",
    title: "Core",
    glob: "src/theme/*",
    branch: "wt/core",
    prNum: "PR #12",
    commitHash: "a8f21c0",
    color: COLORS.violet,
    y: 270,
    startFrame: 120,
    buildStart: 430,
    buildEnd: 990,
    mergeFrame: 1120,
    codeSegments: [
      [
        { w: 72, tone: "accent" },
        { w: 148, tone: "bright" },
        { w: 94, tone: "muted" },
        { w: 120, tone: "accent" },
      ],
      [
        { w: 46, tone: "muted" },
        { w: 196, tone: "bright" },
        { w: 132, tone: "muted" },
        { w: 84, tone: "accent" },
        { w: 68, tone: "bright" },
      ],
      [
        { w: 96, tone: "accent" },
        { w: 110, tone: "muted" },
        { w: 168, tone: "bright" },
      ],
    ],
  },
  {
    id: "audio",
    issueNum: "#3",
    title: "Audio",
    glob: "audio/*",
    branch: "wt/audio",
    prNum: "PR #13",
    commitHash: "b4e9012",
    color: COLORS.cyan,
    y: 445,
    startFrame: 185,
    buildStart: 448,
    buildEnd: 1020,
    mergeFrame: 1270,
    codeSegments: [
      [
        { w: 88, tone: "accent" },
        { w: 134, tone: "muted" },
        { w: 162, tone: "bright" },
        { w: 78, tone: "accent" },
      ],
      [
        { w: 62, tone: "bright" },
        { w: 118, tone: "accent" },
        { w: 184, tone: "muted" },
        { w: 104, tone: "bright" },
      ],
      [
        { w: 112, tone: "muted" },
        { w: 142, tone: "accent" },
        { w: 92, tone: "bright" },
        { w: 128, tone: "muted" },
      ],
    ],
  },
  {
    id: "acts12",
    issueNum: "#4",
    title: "Acts 1-2",
    glob: "src/scenes/Act1-2",
    branch: "wt/acts-1-2",
    prNum: "PR #14",
    commitHash: "c7d44e9",
    color: COLORS.cyanGlow,
    y: 620,
    startFrame: 250,
    buildStart: 462,
    buildEnd: 1042,
    mergeFrame: 1420,
    codeSegments: [
      [
        { w: 66, tone: "accent" },
        { w: 174, tone: "bright" },
        { w: 108, tone: "muted" },
        { w: 138, tone: "accent" },
      ],
      [
        { w: 54, tone: "muted" },
        { w: 144, tone: "accent" },
        { w: 126, tone: "bright" },
        { w: 158, tone: "muted" },
      ],
      [
        { w: 82, tone: "bright" },
        { w: 192, tone: "accent" },
        { w: 98, tone: "muted" },
      ],
    ],
  },
  {
    id: "acts34",
    issueNum: "#5",
    title: "Acts 3-4",
    glob: "src/scenes/Act3-4",
    branch: "wt/acts-3-4",
    prNum: "PR #15",
    commitHash: "f91b3a7",
    color: COLORS.emerald,
    y: 795,
    startFrame: 315,
    buildStart: 476,
    buildEnd: 1060,
    mergeFrame: 1570,
    codeSegments: [
      [
        { w: 94, tone: "accent" },
        { w: 156, tone: "bright" },
        { w: 84, tone: "muted" },
        { w: 112, tone: "bright" },
      ],
      [
        { w: 72, tone: "muted" },
        { w: 168, tone: "bright" },
        { w: 136, tone: "accent" },
        { w: 96, tone: "muted" },
      ],
      [
        { w: 108, tone: "accent" },
        { w: 124, tone: "muted" },
        { w: 146, tone: "bright" },
        { w: 74, tone: "accent" },
      ],
    ],
  },
];

const GitHubIssueIcon: React.FC<{ color: string; size?: number }> = ({
  color,
  size = 16,
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    <circle
      cx="8"
      cy="8"
      r="6.2"
      stroke={color}
      strokeWidth="1.6"
    />
    <circle cx="8" cy="8" r="2.2" fill={color} />
  </svg>
);

const CheckIcon: React.FC<{ color: string; size?: number }> = ({
  color,
  size = 14,
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    <path
      d="M3.2 8.4L6.4 11.6L12.8 4.8"
      stroke={color}
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const LockIcon: React.FC<{ color: string; size?: number }> = ({
  color,
  size = 13,
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    <rect
      x="3.2"
      y="7.2"
      width="9.6"
      height="6.6"
      rx="1.8"
      stroke={color}
      strokeWidth="1.5"
    />
    <path
      d="M5.4 7.2V5.3C5.4 3.86 6.56 2.7 8 2.7C9.44 2.7 10.6 3.86 10.6 5.3V7.2"
      stroke={color}
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

const ShieldIcon: React.FC<{ color: string; size?: number }> = ({
  color,
  size = 16,
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    <path
      d="M8 1.8L13.2 3.9V7.8C13.2 11.1 10.95 13.45 8 14.4C5.05 13.45 2.8 11.1 2.8 7.8V3.9L8 1.8Z"
      stroke={color}
      strokeWidth="1.5"
      strokeLinejoin="round"
      fill={withAlpha(color, 0.14)}
    />
    <path
      d="M5.6 8.1L7.25 9.75L10.6 6.3"
      stroke={color}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const GitBranchIcon: React.FC<{ color: string; size?: number }> = ({
  color,
  size = 14,
}) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="none">
    <circle cx="4.5" cy="3.8" r="1.8" stroke={color} strokeWidth="1.5" />
    <circle cx="4.5" cy="12.2" r="1.8" stroke={color} strokeWidth="1.5" />
    <circle cx="11.8" cy="6.2" r="1.8" stroke={color} strokeWidth="1.5" />
    <path
      d="M4.5 5.6V10.4M11.8 8C11.8 10.2 9.4 10.2 6.3 10.2"
      stroke={color}
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

export const Act3_DisjointMemory: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Dynamic phase badge (always pass hex colors to KineticBadge)
  const phaseLabel =
    frame < 420
      ? "GITHUB MEMORY"
      : frame < 1080
        ? "PARALLEL WORKTREES"
        : "STREAM MERGE → main";
  const phaseColor =
    frame < 420
      ? COLORS.violetGlow
      : frame < 1080
        ? COLORS.cyan
        : COLORS.emerald;
  const phaseEnterFrame = frame < 420 ? 14 : frame < 1080 ? 420 : 1080;

  // Header bar entrance
  const headerProgress = spring({
    frame: Math.max(0, frame - 8),
    fps,
    config: SPRING_SNAPPY,
  });
  const headerOpacity = interpolate(headerProgress, [0, 1], [0, 1], clampOptions);
  const headerY = interpolate(headerProgress, [0, 1], [-14, 0], clampOptions);

  // Left board entrance
  const boardSpring = spring({
    frame: Math.max(0, frame - 18),
    fps,
    config: SPRING_FLUID,
  });
  const boardOpacity = interpolate(boardSpring, [0, 1], [0, 1], clampOptions);
  const boardX = interpolate(boardSpring, [0, 1], [-28, 0], clampOptions);

  // Center & Right headers entrance
  const lanesLabelOpacity = interpolate(frame, [400, 430], [0, 1], clampOptions);
  const mainRailSpring = spring({
    frame: Math.max(0, frame - 360),
    fps,
    config: SPRING_FLUID,
  });
  const mainRailDraw = interpolate(mainRailSpring, [0, 1], [0, 1], clampOptions);

  // Count completed issues for Epic header pill
  const doneCount = LANES.filter((l) => frame >= l.mergeFrame).length;
  const activeCount = LANES.filter(
    (l) => frame >= l.startFrame && frame < l.mergeFrame
  ).length;

  // Bottom badges (cleanly placed side-by-side so zero overlap at any frame)
  const collisionsSpring = spring({
    frame: Math.max(0, frame - 500),
    fps,
    config: SPRING_SNAPPY,
  });
  const collisionsOpacity =
    frame < 500 ? 0 : interpolate(collisionsSpring, [0, 1], [0, 1], clampOptions);
  const collisionsScale = interpolate(
    collisionsSpring,
    [0, 1],
    [0.88, 1],
    clampOptions
  );

  const mergedBannerSpring = spring({
    frame: Math.max(0, frame - 1580),
    fps,
    config: SPRING_SNAPPY,
  });
  const mergedBannerOpacity =
    frame < 1580
      ? 0
      : interpolate(mergedBannerSpring, [0, 1], [0, 1], clampOptions);
  const mergedBannerScale = interpolate(
    mergedBannerSpring,
    [0, 1],
    [0.9, 1],
    clampOptions
  );

  // Subtle ambient pulse for live rails
  const ambientPulse = 0.7 + 0.3 * Math.sin(frame * 0.08);

  return (
    <ObsidianCanvas accentColor={COLORS.violet}>
      <SceneFade durationInFrames={ACT_DURATION}>
        {/* ===== TOP HEADER BAR (y ≈ 48..108) ===== */}
        <div
          style={{
            position: "absolute",
            left: 72,
            right: 72,
            top: 48,
            height: 56,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            opacity: headerOpacity,
            transform: `translateY(${headerY.toFixed(2)}px)`,
            zIndex: 20,
          }}
        >
          <KineticBadge
            text="ACT 03 · 0:55–1:25"
            color={COLORS.violetGlow}
            enterFrame={10}
            size="md"
          />

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontFamily: FONTS.mono,
              fontSize: 18,
              fontWeight: 700,
              letterSpacing: "0.18em",
              color: COLORS.textPrimary,
              textTransform: "uppercase",
              textShadow: `0 0 24px ${withAlpha(COLORS.violetGlow, 0.35)}`,
            }}
          >
            <span
              style={{
                width: 28,
                height: 1,
                backgroundColor: withAlpha(COLORS.violetGlow, 0.55),
              }}
            />
            <span>{ACTS.act3.label}</span>
            <span
              style={{
                width: 28,
                height: 1,
                backgroundColor: withAlpha(COLORS.cyan, 0.55),
              }}
            />
          </div>

          <KineticBadge
            key={phaseLabel}
            text={phaseLabel}
            color={phaseColor}
            enterFrame={phaseEnterFrame}
            size="md"
          />
        </div>

        {/* ===== PURELY HORIZONTAL NON-CROSSING CONNECTORS (SVG layer) ===== */}
        {LANES.map((lane, idx) => {
          const rightEdgeEnter = 450 + idx * 16;
          const mergeEdgeStart = lane.mergeFrame - 55;
          const isMergeEdgeActive = frame >= mergeEdgeStart;
          const preMergeLineOpacity = interpolate(
            frame,
            [rightEdgeEnter, rightEdgeEnter + 20],
            [0, 1],
            clampOptions
          );

          return (
            <React.Fragment key={`edges-${lane.id}`}>
              {/* Left edge: GitHub Epic Ticket -> Worktree Lane */}
              <TentacleEdge
                from={{ x: BOARD_RIGHT, y: lane.y }}
                to={{ x: LANE_LEFT, y: lane.y }}
                color={frame >= lane.mergeFrame ? COLORS.emerald : lane.color}
                enterFrame={405 + idx * 14}
                drawDuration={28}
                strokeWidth={2.5}
                pulseCount={frame >= lane.buildStart && frame < lane.mergeFrame ? 2 : 1}
                pulseSpeed={0.018}
                curvature={0.5}
                opacity={frame >= 405 + idx * 14 ? 0.9 : 0}
              />

              {/* Right edge: Worktree Lane -> main branch rail */}
              {!isMergeEdgeActive ? (
                frame >= rightEdgeEnter && (
                  <svg
                    width={VIDEO_WIDTH}
                    height={VIDEO_HEIGHT}
                    viewBox={`0 0 ${VIDEO_WIDTH} ${VIDEO_HEIGHT}`}
                    style={{
                      position: "absolute",
                      inset: 0,
                      pointerEvents: "none",
                      opacity: preMergeLineOpacity,
                    }}
                  >
                    <line
                      x1={LANE_RIGHT}
                      y1={lane.y}
                      x2={RAIL_X}
                      y2={lane.y}
                      stroke={lane.color}
                      strokeWidth={2}
                      strokeDasharray="6 6"
                      strokeLinecap="round"
                      strokeOpacity={0.28}
                    />
                  </svg>
                )
              ) : (
                <TentacleEdge
                  from={{ x: LANE_RIGHT, y: lane.y }}
                  to={{ x: RAIL_X, y: lane.y }}
                  color={COLORS.emerald}
                  enterFrame={mergeEdgeStart}
                  drawDuration={24}
                  strokeWidth={frame >= lane.mergeFrame ? 3.2 : 2.6}
                  pulseCount={frame < lane.mergeFrame ? 3 : 1}
                  pulseSpeed={frame < lane.mergeFrame ? 0.032 : 0.012}
                  curvature={0.5}
                  opacity={frame >= lane.mergeFrame ? 0.95 : 0.85}
                  dashed={false}
                />
              )}
            </React.Fragment>
          );
        })}

        {/* ===== SUBTLE DISJOINT FENCE DIVIDERS BETWEEN LANES ===== */}
        {lanesLabelOpacity > 0 && (
          <svg
            width={VIDEO_WIDTH}
            height={VIDEO_HEIGHT}
            viewBox={`0 0 ${VIDEO_WIDTH} ${VIDEO_HEIGHT}`}
            style={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              opacity: lanesLabelOpacity,
            }}
          >
            {[357.5, 532.5, 707.5].map((divY, idx) => (
              <g key={`fence-${idx}`}>
                <line
                  x1={LANE_LEFT + 12}
                  y1={divY}
                  x2={LANE_RIGHT - 12}
                  y2={divY}
                  stroke={withAlpha(COLORS.textMuted, 0.35)}
                  strokeWidth="1"
                  strokeDasharray="6 8"
                />
                <circle
                  cx={LANE_LEFT + 12}
                  cy={divY}
                  r="2.2"
                  fill={withAlpha(COLORS.emerald, 0.55)}
                />
                <circle
                  cx={LANE_RIGHT - 12}
                  cy={divY}
                  r="2.2"
                  fill={withAlpha(COLORS.emerald, 0.55)}
                />
              </g>
            ))}
          </svg>
        )}

        {/* ===== COLUMN 1: LEFT — GITHUB EPIC BOARD (x: 72..468) ===== */}
        <div
          style={{
            position: "absolute",
            left: BOARD_LEFT,
            top: BOARD_TOP,
            width: BOARD_WIDTH,
            height: BOARD_HEIGHT,
            borderRadius: 20,
            backgroundColor: COLORS.bgGlass,
            border: `1px solid ${withAlpha(COLORS.violetGlow, 0.28)}`,
            boxShadow: `${SHADOWS.card}, 0 0 40px ${withAlpha(COLORS.violet, 0.12)}`,
            opacity: boardOpacity,
            transform: `translateX(${boardX.toFixed(2)}px)`,
            overflow: "visible",
          }}
        >
          {/* Board Header */}
          <div
            style={{
              height: 46,
              padding: "0 18px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderBottom: `1px solid ${withAlpha(COLORS.violetGlow, 0.16)}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <GitHubIssueIcon color={COLORS.violetGlow} size={15} />
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  color: COLORS.textPrimary,
                }}
              >
                GITHUB MEMORY
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  color: COLORS.violetGlow,
                  backgroundColor: withAlpha(COLORS.violet, 0.16),
                  border: `1px solid ${withAlpha(COLORS.violetGlow, 0.35)}`,
                  padding: "2px 8px",
                  borderRadius: 999,
                }}
              >
                EPIC #1
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  fontWeight: 700,
                  color: doneCount === 4 ? COLORS.emerald : COLORS.textSecondary,
                }}
              >
                {doneCount}/4
              </span>
            </div>
          </div>

          {/* 4 Sub-Issue Ticket Cards aligned to exact lane Y centers */}
          {LANES.map((lane, idx) => {
            const cardEnter = spring({
              frame: Math.max(0, frame - (32 + idx * 18)),
              fps,
              config: SPRING_SNAPPY,
            });
            const cardOpacity = interpolate(cardEnter, [0, 1], [0, 1], clampOptions);
            const cardYOffset = interpolate(cardEnter, [0, 1], [14, 0], clampOptions);

            const isStarted = frame >= lane.startFrame;
            const isDone = frame >= lane.mergeFrame;

            const activeBlend = interpolate(
              frame,
              [lane.startFrame, lane.startFrame + 16],
              [0, 1],
              clampOptions
            );
            const doneBlend = interpolate(
              frame,
              [lane.mergeFrame, lane.mergeFrame + 18],
              [0, 1],
              clampOptions
            );

            const borderColorBase = interpolateColors(
              activeBlend,
              [0, 1],
              [COLORS.textMuted, lane.color]
            );
            const borderColor = interpolateColors(
              doneBlend,
              [0, 1],
              [borderColorBase, COLORS.emerald]
            );

            const statusLabel = isDone
              ? "DONE"
              : isStarted
                ? "IN PROGRESS"
                : "READY";
            const statusColor = isDone
              ? COLORS.emerald
              : isStarted
                ? lane.color
                : COLORS.textMuted;

            const cardTop = lane.y - BOARD_TOP - CARD_HEIGHT / 2;
            const connectorDotColor = isDone
              ? COLORS.emerald
              : isStarted
                ? lane.color
                : COLORS.textMuted;

            // Brief pulse ring when transitioning READY -> IN PROGRESS
            const startFlash =
              isStarted && frame < lane.startFrame + 28
                ? interpolate(
                    frame,
                    [lane.startFrame, lane.startFrame + 28],
                    [0.55, 0],
                    clampOptions
                  )
                : 0;

            return (
              <React.Fragment key={lane.id}>
                <div
                  style={{
                    position: "absolute",
                    left: 18,
                    top: cardTop,
                    width: BOARD_WIDTH - 36,
                    height: CARD_HEIGHT,
                    borderRadius: 14,
                    backgroundColor: isDone
                      ? withAlpha(COLORS.emerald, 0.09)
                      : isStarted
                        ? withAlpha(lane.color, 0.08)
                        : "rgba(15, 23, 42, 0.56)",
                    border: `1px solid ${withAlpha(
                      borderColor,
                      isDone ? 0.85 : isStarted ? 0.72 : 0.28
                    )}`,
                    boxShadow: isDone
                      ? `0 0 24px ${withAlpha(COLORS.emerald, 0.28)}, inset 0 1px 0 rgba(255,255,255,0.06)`
                      : isStarted
                        ? `0 0 20px ${withAlpha(lane.color, 0.2 + startFlash * 0.4)}, inset 0 1px 0 rgba(255,255,255,0.05)`
                        : "inset 0 1px 0 rgba(255,255,255,0.03)",
                    padding: "14px 16px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    opacity: cardOpacity,
                    transform: `translateY(${cardYOffset.toFixed(2)}px)`,
                  }}
                >
                  {/* Top row: Issue number + title + status badge */}
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 10,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                      {isDone ? (
                        <div
                          style={{
                            width: 22,
                            height: 22,
                            borderRadius: "50%",
                            backgroundColor: withAlpha(COLORS.emerald, 0.2),
                            border: `1px solid ${COLORS.emerald}`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <CheckIcon color={COLORS.emerald} size={13} />
                        </div>
                      ) : (
                        <GitHubIssueIcon color={statusColor} size={16} />
                      )}
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 16,
                          fontWeight: 700,
                          color: statusColor,
                        }}
                      >
                        {lane.issueNum}
                      </span>
                      <span
                        style={{
                          fontFamily: FONTS.sans,
                          fontSize: 19,
                          fontWeight: 700,
                          color: COLORS.textPrimary,
                          letterSpacing: "-0.01em",
                        }}
                      >
                        {lane.title}
                      </span>
                    </div>

                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 5,
                        padding: "3px 9px",
                        borderRadius: 999,
                        backgroundColor: withAlpha(statusColor, 0.14),
                        border: `1px solid ${withAlpha(statusColor, 0.5)}`,
                        fontFamily: FONTS.mono,
                        fontSize: 10,
                        fontWeight: 700,
                        letterSpacing: "0.1em",
                        color: isDone
                          ? COLORS.emerald
                          : isStarted
                            ? COLORS.textPrimary
                            : COLORS.textSecondary,
                      }}
                    >
                      {isStarted && !isDone && (
                        <span
                          style={{
                            width: 5,
                            height: 5,
                            borderRadius: "50%",
                            backgroundColor: statusColor,
                            opacity: ambientPulse,
                          }}
                        />
                      )}
                      <span>{isDone ? "DONE ✓" : statusLabel}</span>
                    </div>
                  </div>

                  {/* Bottom row: owned file glob + subtle progress line */}
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 8,
                    }}
                  >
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
                          fontWeight: 600,
                          color: isDone
                            ? COLORS.emerald
                            : isStarted
                              ? COLORS.textSecondary
                              : COLORS.textMuted,
                        }}
                      >
                        {lane.glob}
                      </span>
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 11,
                          fontWeight: 600,
                          color: isDone ? COLORS.emerald : COLORS.textMuted,
                        }}
                      >
                        {isDone ? lane.prNum : isStarted ? lane.branch : "queued"}
                      </span>
                    </div>

                    {/* Mini card status rail */}
                    <div
                      style={{
                        height: 3,
                        borderRadius: 2,
                        backgroundColor: "rgba(148, 163, 184, 0.14)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          borderRadius: 2,
                          width: `${
                            isDone
                              ? 100
                              : isStarted
                                ? Math.round(
                                    interpolate(
                                      frame,
                                      [lane.startFrame, lane.buildEnd],
                                      [14, 92],
                                      clampOptions
                                    )
                                  )
                                : 8
                          }%`,
                          backgroundColor: statusColor,
                          boxShadow: isStarted
                            ? `0 0 8px ${withAlpha(statusColor, 0.7)}`
                            : "none",
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Right-edge stub + optical connector node welding card to TentacleEdge */}
                <div
                  style={{
                    position: "absolute",
                    left: BOARD_WIDTH - 18,
                    top: lane.y - BOARD_TOP - 1,
                    width: 18,
                    height: 2,
                    backgroundColor: withAlpha(connectorDotColor, 0.65),
                    opacity: cardOpacity,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: BOARD_WIDTH - 5,
                    top: lane.y - BOARD_TOP - 5,
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    backgroundColor: connectorDotColor,
                    boxShadow: `0 0 12px ${withAlpha(connectorDotColor, 0.9)}`,
                    opacity: cardOpacity,
                  }}
                />
              </React.Fragment>
            );
          })}
        </div>

        {/* Subtle Board Footer caption (active counter) */}
        <div
          style={{
            position: "absolute",
            left: BOARD_LEFT,
            top: BOARD_TOP + BOARD_HEIGHT + 12,
            width: BOARD_WIDTH,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "0 8px",
            fontFamily: FONTS.mono,
            fontSize: 11,
            letterSpacing: "0.1em",
            color: COLORS.textMuted,
            opacity: boardOpacity,
          }}
        >
          <span>{activeCount > 0 ? `${activeCount} ACTIVE` : doneCount === 4 ? "ALL CLOSED" : "READY"}</span>
          <span>1 WRITER / TICKET</span>
        </div>

        {/* ===== COLUMN 2: CENTER — 4 PARALLEL WORKTREE LANES (x: 528..1392) ===== */}
        <div
          style={{
            position: "absolute",
            left: LANE_LEFT,
            top: 158,
            width: LANE_WIDTH,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "0 4px",
            opacity: lanesLabelOpacity,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.16em",
              color: COLORS.textSecondary,
            }}
          >
            PARALLEL WORKTREE LANES
          </span>
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: COLORS.emerald,
            }}
          >
            DISJOINT FILE SETS · ZERO CROSSING
          </span>
        </div>

        {LANES.map((lane, idx) => {
          const laneEnter = spring({
            frame: Math.max(0, frame - (412 + idx * 14)),
            fps,
            config: SPRING_FLUID,
          });
          const laneOpacity =
            frame < 412 + idx * 14
              ? 0
              : interpolate(laneEnter, [0, 1], [0, 1], clampOptions);
          const laneScaleX = interpolate(laneEnter, [0, 1], [0.94, 1], clampOptions);

          const buildProgress = interpolate(
            frame,
            [lane.buildStart, lane.buildEnd],
            [0, 1],
            clampOptions
          );
          const pct = Math.round(buildProgress * 100);
          const isMerged = frame >= lane.mergeFrame;
          const isBuilding = frame >= lane.buildStart && buildProgress < 1;

          const laneTop = lane.y - LANE_HEIGHT / 2;
          const accentColor = isMerged ? COLORS.emerald : lane.color;
          const shimmerX = ((frame * 3.8 + idx * 170) % (LANE_WIDTH + 220)) - 220;

          return (
            <div
              key={`lane-${lane.id}`}
              style={{
                position: "absolute",
                left: LANE_LEFT,
                top: laneTop,
                width: LANE_WIDTH,
                height: LANE_HEIGHT,
                borderRadius: 16,
                backgroundColor: isMerged
                  ? withAlpha(COLORS.emerald, 0.08)
                  : withAlpha(lane.color, 0.06),
                border: `1px solid ${withAlpha(
                  accentColor,
                  isMerged ? 0.72 : 0.42 + buildProgress * 0.28
                )}`,
                boxShadow: `0 12px 32px rgba(0, 0, 0, 0.42), 0 0 ${
                  isMerged ? 28 : 20
                }px ${withAlpha(accentColor, isMerged ? 0.24 : 0.14)}, inset 0 1px 0 rgba(255,255,255,0.06)`,
                overflow: "hidden",
                opacity: laneOpacity,
                transform: `scaleX(${laneScaleX.toFixed(4)})`,
                transformOrigin: "left center",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                padding: "13px 20px 14px 24px",
              }}
            >
              {/* Left accent rail bar */}
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 0,
                  bottom: 0,
                  width: 5,
                  backgroundColor: accentColor,
                  boxShadow: `0 0 16px ${withAlpha(accentColor, 0.85)}`,
                }}
              />

              {/* Subtle deterministic travelling shimmer while building */}
              {isBuilding && (
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    bottom: 0,
                    left: shimmerX,
                    width: 220,
                    background: `linear-gradient(90deg, transparent, ${withAlpha(
                      lane.color,
                      0.12
                    )}, transparent)`,
                    pointerEvents: "none",
                  }}
                />
              )}

              {/* Lane Header */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  position: "relative",
                  zIndex: 1,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  {/* File glob pill */}
                  <div
                    style={{
                      padding: "4px 12px",
                      borderRadius: 999,
                      backgroundColor: withAlpha(accentColor, 0.16),
                      border: `1px solid ${withAlpha(accentColor, 0.6)}`,
                      fontFamily: FONTS.mono,
                      fontSize: 13,
                      fontWeight: 700,
                      letterSpacing: "0.04em",
                      color: COLORS.textPrimary,
                    }}
                  >
                    {lane.glob}
                  </div>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 12,
                      fontWeight: 600,
                      color: COLORS.textSecondary,
                      letterSpacing: "0.06em",
                    }}
                  >
                    {lane.branch}
                  </span>
                </div>

                {/* Lock / shield ownership badge */}
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "4px 11px",
                    borderRadius: 999,
                    backgroundColor: "rgba(7, 9, 15, 0.62)",
                    border: `1px solid ${withAlpha(
                      isMerged ? COLORS.emerald : accentColor,
                      0.45
                    )}`,
                    fontFamily: FONTS.mono,
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    color: isMerged ? COLORS.emerald : COLORS.textPrimary,
                  }}
                >
                  <LockIcon color={isMerged ? COLORS.emerald : accentColor} size={12} />
                  <span>{isMerged ? `${lane.prNum} MERGED` : "1 WRITER / FILE"}</span>
                </div>
              </div>

              {/* Lane Body: 3 compact animated horizontal syntax bars */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  position: "relative",
                  zIndex: 1,
                }}
              >
                {lane.codeSegments.map((row, rowIdx) => {
                  const rowStart = rowIdx * 0.18;
                  const rowReveal = interpolate(
                    buildProgress,
                    [rowStart, Math.min(1, rowStart + 0.62)],
                    [0, 1],
                    clampOptions
                  );
                  const totalRowWidth = row.reduce((sum, seg) => sum + seg.w + 8, 0);
                  const visibleWidth = totalRowWidth * rowReveal;

                  let cursor = 0;
                  return (
                    <div
                      key={`code-row-${rowIdx}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        height: 8,
                      }}
                    >
                      <span
                        style={{
                          width: 24,
                          fontFamily: FONTS.mono,
                          fontSize: 10,
                          color: withAlpha(COLORS.textMuted, 0.75),
                          lineHeight: 1,
                        }}
                      >
                        {String(rowIdx + 1).padStart(2, "0")}
                      </span>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          overflow: "hidden",
                        }}
                      >
                        {row.map((seg, segIdx) => {
                          const segStart = cursor;
                          cursor += seg.w + 8;
                          const segFraction = Math.max(
                            0,
                            Math.min(1, (visibleWidth - segStart) / seg.w)
                          );
                          const segColor =
                            seg.tone === "accent"
                              ? withAlpha(accentColor, 0.85)
                              : seg.tone === "bright"
                                ? withAlpha(COLORS.textPrimary, 0.42)
                                : withAlpha(COLORS.textSecondary, 0.28);

                          return (
                            <div
                              key={`seg-${segIdx}`}
                              style={{
                                width: Math.max(0, seg.w * segFraction),
                                height: 7,
                                borderRadius: 4,
                                backgroundColor: segColor,
                                boxShadow:
                                  seg.tone === "accent" && segFraction > 0.2
                                    ? `0 0 8px ${withAlpha(accentColor, 0.4)}`
                                    : "none",
                              }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Lane Footer: parallel progress bar */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  position: "relative",
                  zIndex: 1,
                }}
              >
                <div
                  style={{
                    flex: 1,
                    height: 6,
                    borderRadius: 999,
                    backgroundColor: "rgba(15, 23, 42, 0.85)",
                    border: `1px solid ${withAlpha(accentColor, 0.2)}`,
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: "100%",
                      borderRadius: 999,
                      background: isMerged
                        ? `linear-gradient(90deg, ${COLORS.emerald}, #34D399)`
                        : `linear-gradient(90deg, ${withAlpha(
                            lane.color,
                            0.75
                          )}, ${lane.color})`,
                      boxShadow: `0 0 12px ${withAlpha(accentColor, 0.75)}`,
                    }}
                  />
                </div>
                <span
                  style={{
                    width: 44,
                    textAlign: "right",
                    fontFamily: FONTS.mono,
                    fontSize: 12,
                    fontWeight: 700,
                    color: isMerged ? COLORS.emerald : COLORS.textPrimary,
                  }}
                >
                  {pct}%
                </span>
              </div>
            </div>
          );
        })}

        {/* ===== COLUMN 3: RIGHT — LUMINOUS VERTICAL `main` BRANCH RAIL (x = 1524) ===== */}
        {/* `main` Header Pill */}
        <div
          style={{
            position: "absolute",
            left: RAIL_X - 58,
            top: 148,
            padding: "6px 16px",
            borderRadius: 999,
            backgroundColor: COLORS.bgGlass,
            border: `1px solid ${withAlpha(COLORS.emerald, 0.65)}`,
            boxShadow: `0 0 22px ${withAlpha(COLORS.emerald, 0.28)}`,
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            opacity: mainRailDraw,
          }}
        >
          <GitBranchIcon color={COLORS.emerald} size={14} />
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: COLORS.textPrimary,
            }}
          >
            main
          </span>
        </div>

        {/* Vertical Rail Trunk & Merge Effects */}
        <svg
          width={VIDEO_WIDTH}
          height={VIDEO_HEIGHT}
          viewBox={`0 0 ${VIDEO_WIDTH} ${VIDEO_HEIGHT}`}
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            opacity: mainRailDraw,
          }}
        >
          <defs>
            <linearGradient id="main-rail-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COLORS.emerald} />
              <stop offset="55%" stopColor={COLORS.cyan} />
              <stop offset="100%" stopColor={COLORS.emerald} />
            </linearGradient>
          </defs>

          {/* Outer luminous glow line */}
          <line
            x1={RAIL_X}
            y1={RAIL_BOTTOM - (RAIL_BOTTOM - RAIL_TOP) * mainRailDraw}
            x2={RAIL_X}
            y2={RAIL_BOTTOM}
            stroke={COLORS.emerald}
            strokeWidth={12}
            strokeLinecap="round"
            strokeOpacity={0.18}
          />
          {/* Crisp core trunk rail */}
          <line
            x1={RAIL_X}
            y1={RAIL_BOTTOM - (RAIL_BOTTOM - RAIL_TOP) * mainRailDraw}
            x2={RAIL_X}
            y2={RAIL_BOTTOM}
            stroke="url(#main-rail-grad)"
            strokeWidth={4}
            strokeLinecap="round"
          />

          {/* Base commit node at bottom: HEAD · e1a38ab */}
          <circle
            cx={RAIL_X}
            cy={RAIL_BOTTOM}
            r={12}
            fill={withAlpha(COLORS.cyan, 0.18)}
          />
          <circle
            cx={RAIL_X}
            cy={RAIL_BOTTOM}
            r={7}
            fill={COLORS.bg}
            stroke={COLORS.cyan}
            strokeWidth={2.5}
          />

          {/* Sequential streaming PR packets & merge nodes */}
          {LANES.map((lane) => {
            const streamStart = lane.mergeFrame - 40;
            const isStreaming =
              frame >= streamStart && frame < lane.mergeFrame;
            const isMerged = frame >= lane.mergeFrame;

            const streamT = interpolate(
              frame,
              [streamStart, lane.mergeFrame],
              [0, 1],
              clampOptions
            );
            const packetX = interpolate(
              streamT,
              [0, 1],
              [LANE_RIGHT, RAIL_X],
              clampOptions
            );

            // Expanding ripple ring when commit lands on `main`
            const rippleT = isMerged
              ? interpolate(
                  frame,
                  [lane.mergeFrame, lane.mergeFrame + 38],
                  [0, 1],
                  clampOptions
                )
              : 0;
            const rippleR = interpolate(rippleT, [0, 1], [10, 42], clampOptions);
            const rippleOpacity = isMerged
              ? interpolate(rippleT, [0, 0.25, 1], [0.85, 0.65, 0], clampOptions)
              : 0;

            return (
              <g key={`rail-node-${lane.id}`}>
                {/* Dormant junction tick on main rail */}
                {!isMerged && (
                  <circle
                    cx={RAIL_X}
                    cy={lane.y}
                    r={6}
                    fill={COLORS.bg}
                    stroke={withAlpha(lane.color, 0.6)}
                    strokeWidth={2}
                  />
                )}

                {/* Travelling green PR commit packet */}
                {isStreaming && (
                  <g>
                    <line
                      x1={Math.max(LANE_RIGHT, packetX - 42)}
                      y1={lane.y}
                      x2={packetX}
                      y2={lane.y}
                      stroke={COLORS.emerald}
                      strokeWidth={4}
                      strokeLinecap="round"
                      strokeOpacity={0.7}
                    />
                    <circle
                      cx={packetX}
                      cy={lane.y}
                      r={13}
                      fill={withAlpha(COLORS.emerald, 0.28)}
                    />
                    <circle
                      cx={packetX}
                      cy={lane.y}
                      r={6.5}
                      fill={COLORS.emerald}
                      stroke="#FFFFFF"
                      strokeWidth={1.8}
                    />
                  </g>
                )}

                {/* Merged glowing emerald node + expanding ripple ring */}
                {isMerged && (
                  <g>
                    {rippleOpacity > 0 && (
                      <circle
                        cx={RAIL_X}
                        cy={lane.y}
                        r={rippleR}
                        fill="none"
                        stroke={COLORS.emerald}
                        strokeWidth={2.5}
                        strokeOpacity={rippleOpacity}
                      />
                    )}
                    <circle
                      cx={RAIL_X}
                      cy={lane.y}
                      r={16}
                      fill={withAlpha(COLORS.emerald, 0.24)}
                    />
                    <circle
                      cx={RAIL_X}
                      cy={lane.y}
                      r={9.5}
                      fill={COLORS.emerald}
                      stroke="#FFFFFF"
                      strokeWidth={2.2}
                    />
                    {/* Connector line to PR merged card */}
                    <line
                      x1={RAIL_X + 10}
                      y1={lane.y}
                      x2={PR_CARD_LEFT}
                      y2={lane.y}
                      stroke={withAlpha(COLORS.emerald, 0.75)}
                      strokeWidth={2}
                    />
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* Base commit label */}
        <div
          style={{
            position: "absolute",
            left: PR_CARD_LEFT,
            top: RAIL_BOTTOM - 14,
            fontFamily: FONTS.mono,
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: "0.08em",
            color: COLORS.textSecondary,
            opacity: mainRailDraw,
          }}
        >
          HEAD · e1a38ab
        </div>

        {/* PR #XX MERGED Cards to the right of main rail */}
        {LANES.map((lane) => {
          const isMerged = frame >= lane.mergeFrame;
          const cardSpring = spring({
            frame: Math.max(0, frame - lane.mergeFrame),
            fps,
            config: SPRING_SNAPPY,
          });
          const cardOpacity = isMerged
            ? interpolate(cardSpring, [0, 1], [0, 1], clampOptions)
            : 0;
          const cardX = isMerged
            ? interpolate(cardSpring, [0, 1], [-14, 0], clampOptions)
            : -14;

          return (
            <div
              key={`pr-card-${lane.id}`}
              style={{
                position: "absolute",
                left: PR_CARD_LEFT,
                top: lane.y - 34,
                width: PR_CARD_WIDTH,
                height: 68,
                borderRadius: 12,
                backgroundColor: COLORS.bgGlass,
                border: `1px solid ${withAlpha(COLORS.emerald, 0.68)}`,
                boxShadow: `${SHADOWS.emeraldGlow}`,
                padding: "10px 14px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                opacity: cardOpacity,
                transform: `translateX(${cardX.toFixed(2)}px)`,
              }}
            >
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
                    fontSize: 14,
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                    color: COLORS.emerald,
                  }}
                >
                  {lane.prNum} MERGED
                </span>
                <div
                  style={{
                    width: 20,
                    height: 20,
                    borderRadius: "50%",
                    backgroundColor: withAlpha(COLORS.emerald, 0.2),
                    border: `1px solid ${COLORS.emerald}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <CheckIcon color={COLORS.emerald} size={12} />
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  color: COLORS.textSecondary,
                }}
              >
                <span>{lane.issueNum} {lane.title}</span>
                <span style={{ color: COLORS.textMuted }}>{lane.commitHash}</span>
              </div>
            </div>
          );
        })}

        {/* ===== BOTTOM STATUS BAR (y ≈ 932, zero overlap) ===== */}
        <AbsoluteFill
          style={{
            top: 932,
            height: 54,
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 22,
            pointerEvents: "none",
          }}
        >
          {/* 0 COLLISIONS shield badge (frame 500+) */}
          {collisionsOpacity > 0 && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "10px 22px",
                borderRadius: 999,
                backgroundColor: COLORS.bgGlass,
                border: `1px solid ${withAlpha(COLORS.emerald, 0.72)}`,
                boxShadow: `0 0 26px ${withAlpha(COLORS.emerald, 0.32)}, inset 0 1px 0 rgba(255,255,255,0.08)`,
                opacity: collisionsOpacity,
                transform: `scale(${collisionsScale.toFixed(4)})`,
              }}
            >
              <ShieldIcon color={COLORS.emerald} size={18} />
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  color: COLORS.textPrimary,
                }}
              >
                0 COLLISIONS
              </span>
            </div>
          )}

          {/* Final stream merge banner (frames 1580–1800) */}
          {mergedBannerOpacity > 0 && (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 24px",
                borderRadius: 999,
                backgroundColor: withAlpha(COLORS.emerald, 0.14),
                border: `1px solid ${COLORS.emerald}`,
                boxShadow: SHADOWS.emeraldGlow,
                opacity: mergedBannerOpacity,
                transform: `scale(${mergedBannerScale.toFixed(4)})`,
              }}
            >
              <CheckIcon color={COLORS.emerald} size={16} />
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  color: COLORS.textPrimary,
                }}
              >
                STREAM MERGE → main · 0 CONFLICTS
              </span>
            </div>
          )}
        </AbsoluteFill>
      </SceneFade>
    </ObsidianCanvas>
  );
};
