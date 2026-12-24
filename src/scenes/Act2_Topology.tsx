import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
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
  TIER_COLORS,
} from "../theme/tokens";
import { ACTS, VIDEO_HEIGHT, VIDEO_WIDTH } from "../types/storyboard";

interface PositionedNode {
  id: string;
  x: number;
  y: number;
  size: number;
  label?: string;
  enterFrame: number;
  contextPct: number;
}

interface TierRailItem {
  label: string;
  y: number;
  color: string;
  enterFrame: number;
}

const L0_BASE = { x: 960, y: 175, size: 112, label: "L0 MANTLE", enterFrame: 10 };

const L1_XS = [480, 960, 1440] as const;
const L1_LABELS = ["L1-CORE", "L1-AUDIO", "L1-SCENES"] as const;
const L1_ENTER_FRAMES = [310, 345, 380] as const;

const L2_XS = [340, 620, 820, 1100, 1300, 1580] as const;
const L2_PARENTS = [0, 0, 1, 1, 2, 2] as const;
const L2_ENTER_FRAMES = [720, 740, 760, 780, 800, 820] as const;

const L3_XS = [340, 620, 820, 1100, 1300, 1580] as const;
const L3_PARENTS = [0, 1, 2, 3, 4, 5] as const;
const L3_ENTER_FRAMES = [860, 880, 900, 920, 940, 960] as const;

const WORKER_COUNT = 12;
const WORKER_X_START = 260;
const WORKER_X_END = 1660;
const WORKER_STEP = (WORKER_X_END - WORKER_X_START) / (WORKER_COUNT - 1);
const WORKER_PARENTS = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5] as const;

const TIER_RAIL: readonly TierRailItem[] = [
  { label: "L0", y: 175, color: TIER_COLORS.L0, enterFrame: 10 },
  { label: "L1", y: 365, color: COLORS.cyan, enterFrame: 310 },
  { label: "L2", y: 550, color: COLORS.cyanGlow, enterFrame: 720 },
  { label: "L3", y: 720, color: COLORS.emerald, enterFrame: 860 },
  { label: "WORKERS", y: 885, color: COLORS.emerald, enterFrame: 1000 },
];

const clamp01 = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

export const Act2_Topology: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Ambient bloom expansion from compact Act 1 core (frames 0-150) + gentle breathing.
  const bloomSpring = spring({
    frame,
    fps,
    config: SPRING_FLUID,
    durationInFrames: 150,
  });
  const bloomRadius = interpolate(bloomSpring, [0, 1], [140, 620], clamp01);
  const bloomBreath = 1 + Math.sin(frame * 0.028) * 0.05;
  const harmonyRamp = interpolate(frame, [1160, 1340], [0, 1], clamp01);
  const edgeHarmonyOpacity = interpolate(harmonyRamp, [0, 1], [0.76, 0.96], clamp01);

  const l0Float = Math.sin(frame * 0.032) * 4;
  const l0Node: PositionedNode = {
    id: "l0-mantle",
    x: L0_BASE.x,
    y: L0_BASE.y + l0Float,
    size: L0_BASE.size,
    label: L0_BASE.label,
    enterFrame: L0_BASE.enterFrame,
    contextPct: 18 + Math.sin(frame * 0.025) * 4,
  };

  const l1Nodes: PositionedNode[] = L1_XS.map((baseX, i) => ({
    id: `l1-${i}`,
    x: baseX,
    y: 365 + Math.sin(frame * (0.036 + i * 0.004) + i * 1.4) * 3.5,
    size: 78,
    label: L1_LABELS[i],
    enterFrame: L1_ENTER_FRAMES[i],
    contextPct: 18 + Math.sin(frame * 0.029 + i * 1.7) * 6,
  }));

  const l2Nodes: PositionedNode[] = L2_XS.map((baseX, i) => ({
    id: `l2-${i}`,
    x: baseX,
    y: 550 + Math.sin(frame * (0.04 + i * 0.003) + 0.6 + i * 1.1) * 3,
    size: 58,
    label: `L2-${i + 1}`,
    enterFrame: L2_ENTER_FRAMES[i],
    contextPct: 18 + Math.sin(frame * 0.034 + i * 1.3) * 8,
  }));

  const l3Nodes: PositionedNode[] = L3_XS.map((baseX, i) => ({
    id: `l3-${i}`,
    x: baseX,
    y: 720 + Math.sin(frame * (0.042 + i * 0.003) + 1.2 + i * 0.9) * 2.8,
    size: 48,
    label: `L3-${i + 1}`,
    enterFrame: L3_ENTER_FRAMES[i],
    contextPct: 16.5 + Math.sin(frame * 0.038 + i * 1.1) * 8.5,
  }));

  const workerNodes: PositionedNode[] = Array.from(
    { length: WORKER_COUNT },
    (_, i) => {
      const arcOffset = Math.sin((i / (WORKER_COUNT - 1)) * Math.PI) * 40;
      const enterFrame = 1000 + Math.round((i / (WORKER_COUNT - 1)) * 140);
      return {
        id: `worker-${i}`,
        x: WORKER_X_START + i * WORKER_STEP,
        y:
          865 +
          arcOffset +
          Math.sin(frame * (0.048 + (i % 4) * 0.004) + 0.4 + i * 0.75) * 2.2,
        size: 36,
        enterFrame,
        contextPct: 14 + Math.sin(frame * 0.044 + i * 0.95) * 8,
      };
    }
  );

  // Subtle concentric fractal ring rotation driven purely by frame.
  const ringOpacity = interpolate(frame, [0, 90, 1200, 1380], [0, 0.24, 0.28, 0.38], clamp01);
  const ringRotSlow = frame * 0.08;
  const ringRotReverse = -frame * 0.11;

  // HUD entrance and activity ramp.
  const hudEnter = spring({
    frame: Math.max(0, frame - 90),
    fps,
    config: SPRING_SNAPPY,
  });
  const hudOpacity = frame < 90 ? 0 : interpolate(hudEnter, [0, 1], [0, 1], clamp01);
  const hudTranslateY = interpolate(hudEnter, [0, 1], [-12, 0], clamp01);
  const hudGlowStrength = interpolate(frame, [980, 1220], [0.22, 0.55], clamp01);

  return (
    <ObsidianCanvas accentColor={COLORS.violet}>
      <SceneFade durationInFrames={ACTS.act2.durationInFrames}>
        {/* Layer 1: Ambient radial violet bloom behind L0 + concentric fractal rings */}
        <AbsoluteFill style={{ pointerEvents: "none", zIndex: 0 }}>
          <div
            style={{
              position: "absolute",
              left: L0_BASE.x,
              top: L0_BASE.y,
              width: bloomRadius * 2 * bloomBreath,
              height: bloomRadius * 2 * bloomBreath,
              transform: "translate(-50%, -50%)",
              borderRadius: "50%",
              backgroundImage: `radial-gradient(circle, rgba(139, 92, 246, 0.32) 0%, rgba(139, 92, 246, 0.12) 34%, rgba(34, 211, 238, 0.05) 58%, transparent 74%)`,
            }}
          />

          <svg
            width={VIDEO_WIDTH}
            height={VIDEO_HEIGHT}
            viewBox={`0 0 ${VIDEO_WIDTH} ${VIDEO_HEIGHT}`}
            style={{
              position: "absolute",
              inset: 0,
              opacity: ringOpacity,
              overflow: "visible",
            }}
          >
            <g transform={`translate(${L0_BASE.x} ${L0_BASE.y}) rotate(${ringRotSlow})`}>
              <circle
                r={150}
                fill="none"
                stroke={COLORS.violetGlow}
                strokeWidth={1.2}
                strokeDasharray="10 14"
              />
              <circle
                r={260}
                fill="none"
                stroke={COLORS.violet}
                strokeWidth={1}
                strokeOpacity={0.55}
                strokeDasharray="24 22"
              />
            </g>
            <g transform={`translate(${L0_BASE.x} ${L0_BASE.y}) rotate(${ringRotReverse})`}>
              <circle
                r={205}
                fill="none"
                stroke={COLORS.cyan}
                strokeWidth={1}
                strokeOpacity={0.5}
                strokeDasharray="6 18 28 18"
              />
              <circle
                r={365}
                fill="none"
                stroke={COLORS.cyanGlow}
                strokeWidth={0.9}
                strokeOpacity={0.32}
                strokeDasharray="40 30"
              />
            </g>
          </svg>
        </AbsoluteFill>

        {/* Layer 2: Left-edge subtle tier rail */}
        <AbsoluteFill style={{ pointerEvents: "none", zIndex: 1 }}>
          {TIER_RAIL.map((tier) => {
            const tierEnter = spring({
              frame: Math.max(0, frame - tier.enterFrame),
              fps,
              config: SPRING_SNAPPY,
            });
            const opacity =
              frame < tier.enterFrame
                ? 0
                : interpolate(tierEnter, [0, 1], [0, 0.9], clamp01);
            const xOffset = interpolate(tierEnter, [0, 1], [-8, 0], clamp01);

            return (
              <div
                key={tier.label}
                style={{
                  position: "absolute",
                  left: 56,
                  top: tier.y,
                  width: 96,
                  transform: `translate(${xOffset.toFixed(2)}px, -50%)`,
                  opacity,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: "50%",
                    backgroundColor: tier.color,
                    boxShadow: `0 0 8px ${tier.color}`,
                    flexShrink: 0,
                  }}
                />
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    color: COLORS.textSecondary,
                    lineHeight: 1,
                    whiteSpace: "nowrap",
                  }}
                >
                  {tier.label}
                </span>
              </div>
            );
          })}
        </AbsoluteFill>

        {/* Layer 3: All 27 TentacleEdge components in one container behind all nodes */}
        <AbsoluteFill style={{ pointerEvents: "none", zIndex: 2 }}>
          {/* 3 L0 -> L1 edges */}
          {l1Nodes.map((target, i) => (
            <TentacleEdge
              key={`edge-l0-l1-${i}`}
              from={{ x: l0Node.x, y: l0Node.y }}
              to={{ x: target.x, y: target.y }}
              color={COLORS.cyan}
              enterFrame={290 + i * 30}
              drawDuration={38}
              strokeWidth={3.2}
              pulseCount={3}
              pulseSpeed={0.013}
              curvature={0.46}
              opacity={edgeHarmonyOpacity}
            />
          ))}

          {/* 6 L1 -> L2 edges */}
          {l2Nodes.map((target, i) => {
            const parent = l1Nodes[L2_PARENTS[i]];
            return (
              <TentacleEdge
                key={`edge-l1-l2-${i}`}
                from={{ x: parent.x, y: parent.y }}
                to={{ x: target.x, y: target.y }}
                color={COLORS.cyanGlow}
                enterFrame={690 + i * 18}
                drawDuration={32}
                strokeWidth={2.4}
                pulseCount={2}
                pulseSpeed={0.012}
                curvature={0.48}
                opacity={edgeHarmonyOpacity * 0.94}
              />
            );
          })}

          {/* 6 L2 -> L3 edges */}
          {l3Nodes.map((target, i) => {
            const parent = l2Nodes[L3_PARENTS[i]];
            return (
              <TentacleEdge
                key={`edge-l2-l3-${i}`}
                from={{ x: parent.x, y: parent.y }}
                to={{ x: target.x, y: target.y }}
                color={COLORS.emerald}
                enterFrame={830 + i * 18}
                drawDuration={28}
                strokeWidth={2.0}
                pulseCount={2}
                pulseSpeed={0.014}
                curvature={0.44}
                opacity={edgeHarmonyOpacity * 0.92}
              />
            );
          })}

          {/* 12 L3 -> WORKER edges */}
          {workerNodes.map((target, i) => {
            const parent = l3Nodes[WORKER_PARENTS[i]];
            return (
              <TentacleEdge
                key={`edge-l3-worker-${i}`}
                from={{ x: parent.x, y: parent.y }}
                to={{ x: target.x, y: target.y }}
                color={COLORS.emerald}
                enterFrame={970 + Math.round((i / (WORKER_COUNT - 1)) * 140)}
                drawDuration={26}
                strokeWidth={1.6}
                pulseCount={frame >= 1200 ? 3 : 2}
                pulseSpeed={0.015}
                curvature={0.45}
                opacity={edgeHarmonyOpacity * 0.9}
              />
            );
          })}
        </AbsoluteFill>

        {/* Layer 3b: Opaque node core occluders behind all 28 GlowingNodes */}
        <AbsoluteFill style={{ pointerEvents: "none", zIndex: 3 }}>
          {[l0Node, ...l1Nodes, ...l2Nodes, ...l3Nodes, ...workerNodes].map(
            (node) => {
              const entered = frame >= node.enterFrame;
              const localFrame = Math.max(0, frame - node.enterFrame);
              const entrance = entered
                ? spring({
                    frame: localFrame,
                    fps,
                    config: SPRING_SNAPPY,
                  })
                : 0;
              const scale = interpolate(entrance, [0, 1], [0.35, 1]);
              const opacity = interpolate(
                entrance,
                [0, 0.4, 1],
                [0, 0.85, 1],
                clamp01
              );
              const occluderSize = node.size + 1;

              return (
                <div
                  key={`occluder-${node.id}`}
                  style={{
                    position: "absolute",
                    left: node.x,
                    top: node.y,
                    width: occluderSize,
                    height: occluderSize,
                    borderRadius: "50%",
                    backgroundColor: COLORS.bg,
                    transform: `translate(-50%, -50%) scale(${scale})`,
                    opacity,
                  }}
                />
              );
            }
          )}
        </AbsoluteFill>

        {/* Layer 4: All 28 GlowingNode components in one container above all edges */}
        <AbsoluteFill style={{ pointerEvents: "none", zIndex: 4 }}>
          <GlowingNode
            x={l0Node.x}
            y={l0Node.y}
            tier="L0"
            size={l0Node.size}
            color={TIER_COLORS.L0}
            enterFrame={l0Node.enterFrame}
            contextPct={l0Node.contextPct}
          />

          {l1Nodes.map((node) => (
            <GlowingNode
              key={node.id}
              x={node.x}
              y={node.y}
              tier="L1"
              size={node.size}
              color={COLORS.cyan}
              enterFrame={node.enterFrame}
              contextPct={node.contextPct}
            />
          ))}

          {l2Nodes.map((node) => (
            <GlowingNode
              key={node.id}
              x={node.x}
              y={node.y}
              tier="L2"
              size={node.size}
              color={COLORS.cyanGlow}
              enterFrame={node.enterFrame}
              contextPct={node.contextPct}
            />
          ))}

          {l3Nodes.map((node) => (
            <GlowingNode
              key={node.id}
              x={node.x}
              y={node.y}
              tier="L3"
              size={node.size}
              color={COLORS.emerald}
              enterFrame={node.enterFrame}
              contextPct={node.contextPct}
            />
          ))}

          {workerNodes.map((node) => (
            <GlowingNode
              key={node.id}
              x={node.x}
              y={node.y}
              tier="WORKER"
              size={node.size}
              color={COLORS.emerald}
              enterFrame={node.enterFrame}
              contextPct={node.contextPct}
            />
          ))}
        </AbsoluteFill>

        {/* Layer 4b: Dedicated node label pills above edges & pulse dots */}
        <AbsoluteFill style={{ pointerEvents: "none", zIndex: 6 }}>
          {[l0Node, ...l1Nodes, ...l2Nodes, ...l3Nodes].map((node) => {
            if (!node.label) {
              return null;
            }
            const entered = frame >= node.enterFrame;
            const localFrame = Math.max(0, frame - node.enterFrame);
            const entrance = entered
              ? spring({
                  frame: localFrame,
                  fps,
                  config: SPRING_SNAPPY,
                })
              : 0;
            const opacity = interpolate(entrance, [0, 0.4, 1], [0, 0.85, 1], clamp01);
            const scale = interpolate(entrance, [0, 1], [0.85, 1], clamp01);

            const ringStroke = Math.max(3, Math.round(node.size * 0.06));
            const ringRadius = node.size / 2 + Math.max(6, Math.round(node.size * 0.1));
            const labelTop = node.y + ringRadius + ringStroke + 6;
            const isL0 = node.id === l0Node.id;

            return (
              <div
                key={`label-${node.id}`}
                style={{
                  position: "absolute",
                  left: node.x,
                  top: labelTop,
                  transform: `translate(-50%, 0) scale(${scale})`,
                  opacity,
                  backgroundColor: "rgba(7, 9, 15, 0.88)",
                  border: isL0
                    ? "1px solid rgba(139, 92, 246, 0.32)"
                    : "1px solid rgba(148, 163, 184, 0.18)",
                  borderRadius: 6,
                  padding: isL0 ? "3px 10px" : "2px 8px",
                  backdropFilter: "blur(6px)",
                  fontFamily: FONTS.sans,
                  fontWeight: 600,
                  color: COLORS.textPrimary,
                  fontSize: Math.max(12, Math.round(node.size * 0.2)),
                  letterSpacing: "-0.01em",
                  whiteSpace: "nowrap",
                  lineHeight: 1.2,
                  boxShadow: "0 2px 10px rgba(7, 9, 15, 0.7)",
                }}
              >
                {node.label}
              </div>
            );
          })}
        </AbsoluteFill>

        {/* Layer 5: Top-left header badge */}
        <div
          style={{
            position: "absolute",
            left: 52,
            top: 44,
            zIndex: 10,
          }}
        >
          <KineticBadge
            text={ACTS.act2.label}
            color={COLORS.cyan}
            size="lg"
            enterFrame={12}
            dot
          />
        </div>

        {/* Layer 6: Top-right compact glassmorphic throughput HUD */}
        <div
          style={{
            position: "absolute",
            right: 52,
            top: 44,
            width: 340,
            zIndex: 10,
            padding: "16px 20px",
            borderRadius: 16,
            backgroundColor: COLORS.bgGlass,
            backdropFilter: "blur(12px)",
            border: `1px solid ${COLORS.borderCyan}`,
            boxShadow: SHADOWS.card,
            opacity: hudOpacity,
            transform: `translateY(${hudTranslateY.toFixed(2)}px)`,
            display: "flex",
            flexDirection: "column",
            gap: 12,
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
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: COLORS.textPrimary,
              }}
            >
              12 PARALLEL STREAMS
            </span>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                backgroundColor: COLORS.emerald,
                opacity: 0.5 + 0.5 * Math.sin(frame * 0.14),
                boxShadow: `0 0 10px ${COLORS.emerald}`,
              }}
            />
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(6, 1fr)",
              gap: 6,
            }}
          >
            {workerNodes.map((worker, i) => {
              const awake = interpolate(
                frame,
                [worker.enterFrame - 20, worker.enterFrame + 40],
                [0.14, 1],
                clamp01
              );
              const wave =
                0.5 +
                0.35 * Math.sin(frame * (0.09 + (i % 5) * 0.014) + i * 0.85) +
                0.15 * Math.sin(((frame * 0.6 + i * 19) % 100) * 0.0628);
              const fillPct = Math.round(
                interpolate(awake * wave, [0, 1], [10, 96], clamp01)
              );

              return (
                <div
                  key={`stream-${i}`}
                  style={{
                    height: 6,
                    borderRadius: 999,
                    backgroundColor: "rgba(148, 163, 184, 0.16)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${fillPct}%`,
                      height: "100%",
                      borderRadius: 999,
                      backgroundColor: COLORS.emerald,
                      opacity: interpolate(awake, [0.14, 1], [0.35, 0.95], clamp01),
                      boxShadow: `0 0 ${Math.round(4 + hudGlowStrength * 10)}px ${COLORS.emerald}`,
                    }}
                  />
                </div>
              );
            })}
          </div>

          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: "0.1em",
              color: COLORS.emerald,
            }}
          >
            ISOLATED CONTEXTS · &lt; 30%
          </div>
        </div>
      </SceneFade>
    </ObsidianCanvas>
  );
};
