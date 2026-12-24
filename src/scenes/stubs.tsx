import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import {
  CodeCard,
  ContextMeter,
  GlowingNode,
  KineticBadge,
  ObsidianCanvas,
  SceneFade,
  TentacleEdge,
} from "../components";
import { COLORS, FONTS, TIER_COLORS } from "../theme/tokens";
import { ACTS, type OrgTier } from "../types/storyboard";

const ACT1_NODES = {
  l0: { x: 960, y: 290 },
  l1Left: { x: 560, y: 540 },
  l1Right: { x: 1360, y: 540 },
  worker: { x: 960, y: 740 },
} as const;

export const Act1_SingleChat: React.FC = () => {
  const frame = useCurrentFrame();
  const contextPct = Math.round(
    interpolate(frame, [0, 90, 240], [34, 78, 94], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }),
  );

  return (
    <ObsidianCanvas accentColor={COLORS.violet} gridOpacity={0.22} showVignette>
      <SceneFade
        durationInFrames={ACTS.act1.durationInFrames}
        fadeInFrames={18}
        fadeOutFrames={24}
      >
        {/* Top KineticBadge */}
        <div
          style={{
            position: "absolute",
            top: 64,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            zIndex: 10,
          }}
        >
          <KineticBadge
            text={ACTS.act1.label}
            color={COLORS.crimson}
            size="lg"
            enterFrame={6}
            dot
          />
        </div>

        {/* SVG Tentacle Edges connecting the org topology */}
        <AbsoluteFill style={{ pointerEvents: "none", zIndex: 1 }}>
          <TentacleEdge
            from={ACT1_NODES.l0}
            to={ACT1_NODES.l1Left}
            color={COLORS.violet}
            enterFrame={12}
            drawDuration={28}
            strokeWidth={3}
            pulseCount={2}
            curvature={0.25}
          />
          <TentacleEdge
            from={ACT1_NODES.l0}
            to={ACT1_NODES.l1Right}
            color={COLORS.cyan}
            enterFrame={16}
            drawDuration={28}
            strokeWidth={3}
            pulseCount={2}
            curvature={-0.25}
          />
          <TentacleEdge
            from={ACT1_NODES.l1Left}
            to={ACT1_NODES.worker}
            color={COLORS.emerald}
            enterFrame={24}
            drawDuration={26}
            strokeWidth={2.5}
            pulseCount={1}
            curvature={-0.18}
          />
          <TentacleEdge
            from={ACT1_NODES.l1Right}
            to={ACT1_NODES.worker}
            color={COLORS.amber}
            enterFrame={28}
            drawDuration={26}
            strokeWidth={2.5}
            pulseCount={1}
            curvature={0.18}
            dashed
          />
        </AbsoluteFill>

        {/* Bioluminescent Nodes */}
        <AbsoluteFill style={{ pointerEvents: "none", zIndex: 4 }}>
          <GlowingNode
            x={ACT1_NODES.l0.x}
            y={ACT1_NODES.l0.y}
            tier="L0"
            label="MONOLITH CHAT"
            sublabel="SINGLE THREAD"
            size={104}
            color={TIER_COLORS.L0}
            enterFrame={8}
            pulse
            contextPct={contextPct}
          />
          <GlowingNode
            x={ACT1_NODES.l1Left.x}
            y={ACT1_NODES.l1Left.y}
            tier="L1"
            label="ARCH"
            sublabel="BLOCKED"
            size={76}
            color={TIER_COLORS.L1}
            enterFrame={18}
            pulse
            contextPct={62}
          />
          <GlowingNode
            x={ACT1_NODES.l1Right.x}
            y={ACT1_NODES.l1Right.y}
            tier="L2"
            label="BUILD"
            sublabel="QUEUED"
            size={76}
            color={TIER_COLORS.L2}
            enterFrame={22}
            pulse
            contextPct={48}
          />
          <GlowingNode
            x={ACT1_NODES.worker.x}
            y={ACT1_NODES.worker.y}
            tier="WORKER"
            label="TASK"
            sublabel="SERIAL"
            size={68}
            color={TIER_COLORS.WORKER}
            enterFrame={28}
            pulse
          />
        </AbsoluteFill>

        {/* CodeCard on the left */}
        <div
          style={{
            position: "absolute",
            left: 96,
            top: 320,
            zIndex: 8,
          }}
        >
          <CodeCard
            title="session.log"
            subtitle="monolith-thread"
            badge="OVERFLOW"
            badgeColor={COLORS.crimson}
            accentColor={COLORS.violet}
            width={368}
            height={250}
            enterFrame={20}
            lines={[
              { widthPct: 78, indent: 0, color: COLORS.violetGlow },
              { widthPct: 62, indent: 1, color: COLORS.cyan },
              { widthPct: 88, indent: 2, color: COLORS.textSecondary },
              { widthPct: 54, indent: 2, color: COLORS.amber },
              { widthPct: 72, indent: 1, color: COLORS.crimson },
              { widthPct: 40, indent: 0, color: COLORS.textMuted },
            ]}
          />
        </div>

        {/* CodeCard on the right */}
        <div
          style={{
            position: "absolute",
            right: 96,
            top: 320,
            zIndex: 8,
          }}
        >
          <CodeCard
            title="context_window.ts"
            subtitle="attention-decay"
            badge="SERIAL"
            badgeColor={COLORS.amber}
            accentColor={COLORS.cyan}
            width={368}
            height={250}
            enterFrame={26}
            lines={[
              { widthPct: 82, indent: 0, color: COLORS.cyanGlow },
              { widthPct: 70, indent: 1, color: COLORS.emerald },
              { widthPct: 60, indent: 2, color: COLORS.textSecondary },
              { widthPct: 90, indent: 2, color: COLORS.crimson },
              { widthPct: 46, indent: 1, color: COLORS.amber },
              { widthPct: 35, indent: 0, color: COLORS.textMuted },
            ]}
          />
        </div>

        {/* Bottom ContextMeter */}
        <div
          style={{
            position: "absolute",
            bottom: 84,
            left: 0,
            right: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 14,
            zIndex: 10,
          }}
        >
          <ContextMeter
            value={contextPct}
            width={680}
            height={26}
            label="CONTEXT SATURATION"
            showPercent
            glitchThreshold={80}
          />
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 16,
              letterSpacing: "0.14em",
              color: COLORS.textSecondary,
              textTransform: "uppercase",
            }}
          >
            FRACTALPUS · ACT 01 · DESIGN SYSTEM SMOKE PREVIEW
          </div>
        </div>
      </SceneFade>
    </ObsidianCanvas>
  );
};

interface PlaceholderActProps {
  actLabel: string;
  durationInFrames: number;
  tier: OrgTier;
  accentColor: string;
  title: string;
  sublabel: string;
}

const PlaceholderAct: React.FC<PlaceholderActProps> = ({
  actLabel,
  durationInFrames,
  tier,
  accentColor,
  title,
  sublabel,
}) => (
  <ObsidianCanvas accentColor={accentColor} gridOpacity={0.2} showVignette>
    <SceneFade durationInFrames={durationInFrames} fadeInFrames={18} fadeOutFrames={24}>
      <div
        style={{
          position: "absolute",
          top: 96,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <KineticBadge text={actLabel} color={accentColor} size="lg" enterFrame={8} dot />
      </div>
      <GlowingNode
        x={960}
        y={540}
        tier={tier}
        label={title}
        sublabel={sublabel}
        size={132}
        color={accentColor}
        enterFrame={14}
        pulse
      />
    </SceneFade>
  </ObsidianCanvas>
);

export const Act2_Topology: React.FC = () => (
  <PlaceholderAct
    actLabel={ACTS.act2.label}
    durationInFrames={ACTS.act2.durationInFrames}
    tier="L0"
    accentColor={TIER_COLORS.L0}
    title="TOPOLOGY"
    sublabel="L0 -> L1 -> L2 -> WORKER"
  />
);

export const Act3_DisjointMemory: React.FC = () => (
  <PlaceholderAct
    actLabel={ACTS.act3.label}
    durationInFrames={ACTS.act3.durationInFrames}
    tier="L1"
    accentColor={TIER_COLORS.L1}
    title="DISJOINT"
    sublabel="SHARED-NOTHING FILES"
  />
);

export const Act4_ShiftHandoff: React.FC = () => (
  <PlaceholderAct
    actLabel={ACTS.act4.label}
    durationInFrames={ACTS.act4.durationInFrames}
    tier="L2"
    accentColor={TIER_COLORS.L2}
    title="HANDOFF"
    sublabel="STATE SNAPSHOT"
  />
);

export const Act5_GearingRails: React.FC = () => (
  <PlaceholderAct
    actLabel={ACTS.act5.label}
    durationInFrames={ACTS.act5.durationInFrames}
    tier="L3"
    accentColor={COLORS.amber}
    title="RAILS"
    sublabel="MODEL TIERS & GATES"
  />
);

export const Act6_MetaPayoff: React.FC = () => (
  <PlaceholderAct
    actLabel={ACTS.act6.label}
    durationInFrames={ACTS.act6.durationInFrames}
    tier="WORKER"
    accentColor={COLORS.emerald}
    title="FRACTALPUS"
    sublabel="SELF-HOSTED DEMO"
  />
);
