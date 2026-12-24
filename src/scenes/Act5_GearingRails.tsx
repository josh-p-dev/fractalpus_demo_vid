import React, { useMemo } from "react";
import {
  Easing,
  interpolate,
  interpolateColors,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { KineticBadge, ObsidianCanvas, SceneFade } from "../components";
import {
  COLORS,
  FONTS,
  SHADOWS,
  SPRING_FLUID,
  SPRING_SNAPPY,
} from "../theme/tokens";
import { ACTS } from "../types/storyboard";

const EMERALD_GLOW = "#34D399";
const GEAR_MODULE = 14.75;

const withAlpha = (color: string, alpha: number): string => {
  const clamped = Math.max(0, Math.min(1, alpha));
  const trimmed = color.trim();
  if (trimmed.startsWith("#")) {
    const hex = trimmed.slice(1);
    const full =
      hex.length === 3
        ? hex
            .split("")
            .map((ch) => ch + ch)
            .join("")
        : hex;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${clamped})`;
  }
  const rgbMatch = trimmed.match(/rgba?\(([^)]+)\)/i);
  if (rgbMatch) {
    const parts = rgbMatch[1].split(",").map((p) => p.trim());
    return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${clamped})`;
  }
  return trimmed;
};

interface Point2D {
  x: number;
  y: number;
}

const evalCubicBezier = (
  p0: Point2D,
  p1: Point2D,
  p2: Point2D,
  p3: Point2D,
  t: number
): Point2D => {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
};

const cubicPathD = (p0: Point2D, p1: Point2D, p2: Point2D, p3: Point2D): string =>
  `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} C ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}, ${p3.x.toFixed(1)} ${p3.y.toFixed(1)}`;

const buildGearPath = (teeth: number, moduleSize: number): string => {
  const rPitch = (moduleSize * teeth) / 2;
  const addendum = 0.85 * moduleSize;
  const dedendum = 1.05 * moduleSize;
  const rOuter = rPitch + addendum;
  const rRoot = rPitch - dedendum;
  const step = (Math.PI * 2) / teeth;

  const halfTip = step * 0.16;
  const halfRoot = step * 0.31;

  const commands: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const c = i * step;
    const a0 = c - halfRoot;
    const a1 = c - halfTip;
    const a2 = c + halfTip;
    const a3 = c + halfRoot;
    const aNext = (i + 1) * step - halfRoot;

    const p0x = Math.cos(a0) * rRoot;
    const p0y = Math.sin(a0) * rRoot;
    const p1x = Math.cos(a1) * rOuter;
    const p1y = Math.sin(a1) * rOuter;
    const p2x = Math.cos(a2) * rOuter;
    const p2y = Math.sin(a2) * rOuter;
    const p3x = Math.cos(a3) * rRoot;
    const p3y = Math.sin(a3) * rRoot;
    const p4x = Math.cos(aNext) * rRoot;
    const p4y = Math.sin(aNext) * rRoot;

    if (i === 0) {
      commands.push(`M ${p0x.toFixed(2)} ${p0y.toFixed(2)}`);
    } else {
      commands.push(`L ${p0x.toFixed(2)} ${p0y.toFixed(2)}`);
    }
    commands.push(`L ${p1x.toFixed(2)} ${p1y.toFixed(2)}`);
    commands.push(
      `A ${rOuter.toFixed(2)} ${rOuter.toFixed(2)} 0 0 1 ${p2x.toFixed(2)} ${p2y.toFixed(2)}`
    );
    commands.push(`L ${p3x.toFixed(2)} ${p3y.toFixed(2)}`);
    commands.push(
      `A ${rRoot.toFixed(2)} ${rRoot.toFixed(2)} 0 0 1 ${p4x.toFixed(2)} ${p4y.toFixed(2)}`
    );
  }
  commands.push("Z");
  return commands.join(" ");
};

interface GearSpec {
  id: string;
  teeth: number;
  cx: number;
  cy: number;
  color: string;
  glow: string;
  spokes: number;
  title: string;
  subtitle: string;
}

interface GateSpec {
  index: string;
  title: string;
  subtitle: string;
  activeStart: number;
  passFrame: number;
}

const GATES: GateSpec[] = [
  {
    index: "01",
    title: "TYPECHECK & TESTS",
    subtitle: "tsc --noEmit · unit & render suites",
    activeStart: 700,
    passFrame: 770,
  },
  {
    index: "02",
    title: "OSS-SHIELD",
    subtitle: "zero secrets · safety boundaries verified",
    activeStart: 850,
    passFrame: 920,
  },
  {
    index: "03",
    title: "DISJOINT LOCK",
    subtitle: "1 writer per file · 0 merge collisions",
    activeStart: 1000,
    passFrame: 1070,
  },
  {
    index: "04",
    title: "INDEPENDENT VERIFIER",
    subtitle: "read-only audit · multi-frame PNG proof",
    activeStart: 1150,
    passFrame: 1220,
  },
];

export const Act5_GearingRails: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Exact interlocking gear layout inside SVG viewBox 0 0 856 560
  const gears = useMemo(() => {
    const z1 = 16;
    const z2 = 12;
    const z3 = 8;
    const d12 = (GEAR_MODULE * (z1 + z2)) / 2; // 206.5
    const d23 = (GEAR_MODULE * (z2 + z3)) / 2; // 147.5
    const alpha12 = (32 * Math.PI) / 180;
    const alpha23 = (-42 * Math.PI) / 180;

    const g1: GearSpec = {
      id: "l0",
      teeth: z1,
      cx: 355,
      cy: 215,
      color: COLORS.violet,
      glow: COLORS.violetGlow,
      spokes: 5,
      title: "L0 STRATEGY",
      subtitle: "HEAVY REASONING",
    };
    const g2: GearSpec = {
      id: "l1",
      teeth: z2,
      cx: g1.cx + d12 * Math.cos(alpha12),
      cy: g1.cy + d12 * Math.sin(alpha12),
      color: COLORS.cyan,
      glow: COLORS.cyanGlow,
      spokes: 4,
      title: "L1 DOMAIN",
      subtitle: "COORDINATOR",
    };
    const g3: GearSpec = {
      id: "fast",
      teeth: z3,
      cx: g2.cx + d23 * Math.cos(alpha23),
      cy: g2.cy + d23 * Math.sin(alpha23),
      color: COLORS.emerald,
      glow: EMERALD_GLOW,
      spokes: 3,
      title: "L2 / L3 / WORKER",
      subtitle: "FAST · ECONOMICAL",
    };

    const phi12 = Math.atan2(g2.cy - g1.cy, g2.cx - g1.cx);
    const phi23 = Math.atan2(g3.cy - g2.cy, g3.cx - g2.cx);

    return {
      g1,
      g2,
      g3,
      phi12,
      phi23,
      path1: buildGearPath(z1, GEAR_MODULE),
      path2: buildGearPath(z2, GEAR_MODULE),
      path3: buildGearPath(z3, GEAR_MODULE),
    };
  }, []);

  // Deterministic rotation ramp -> steady high-precision angular velocity
  const rampFrames = 48;
  const omegaBase = 0.0085;
  const theta1 =
    frame < rampFrames
      ? omegaBase * ((frame * frame) / (2 * rampFrames))
      : omegaBase * (rampFrames / 2 + (frame - rampFrames));

  const theta2 =
    gears.phi12 +
    Math.PI -
    (gears.g1.teeth / gears.g2.teeth) * (theta1 - gears.phi12) -
    Math.PI / gears.g2.teeth;

  const theta3 =
    gears.phi23 +
    Math.PI -
    (gears.g2.teeth / gears.g3.teeth) * (theta2 - gears.phi23) -
    Math.PI / gears.g3.teeth;

  const deg1 = (theta1 * 180) / Math.PI;
  const deg2 = (theta2 * 180) / Math.PI;
  const deg3 = (theta3 * 180) / Math.PI;

  // Routing bezier curves from ROUTER node to each gear intake
  const routes = useMemo(
    () => ({
      l0: {
        p0: { x: 124, y: 236 },
        p1: { x: 168, y: 236 },
        p2: { x: 174, y: 215 },
        p3: { x: 222, y: 215 },
      },
      l1: {
        p0: { x: 124, y: 250 },
        p1: { x: 192, y: 250 },
        p2: { x: 210, y: 392 },
        p3: { x: 422, y: 360 },
      },
      fast: {
        p0: { x: 124, y: 264 },
        p1: { x: 186, y: 444 },
        p2: { x: 580, y: 492 },
        p3: { x: 694, y: 286 },
      },
    }),
    []
  );

  // Panel entrances
  const leftEnter = spring({
    frame: frame - 8,
    fps,
    config: SPRING_FLUID,
  });
  const rightEnter = spring({
    frame: frame - 16,
    fps,
    config: SPRING_FLUID,
  });

  // Velocity / Token Cost bars (smoothly animate across 60..540)
  const velocityPct = interpolate(frame, [45, 420], [18, 92], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const costPct = interpolate(frame, [45, 440], [88, 22], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  // Center bridge conduit & PR #42 handoff pulse (600..695)
  const bridgeGlow = interpolate(frame, [595, 650], [0.16, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const bridgePulseT = interpolate(frame, [620, 692], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const bridgePulseVisible = frame >= 618 && frame <= 696;

  // Right panel standby -> active illumination
  const railsActive = interpolate(frame, [630, 695], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const railsOpacity = 0.48 + 0.52 * railsActive;

  // PR #42 vertical rail packet travel across the 4 gates
  const railTrackTop = 148;
  const railGateSpacing = 128;
  const railGateCenters = GATES.map((_, i) => railTrackTop + i * railGateSpacing);
  const railTrackBottom = railGateCenters[3];

  const packetY = interpolate(
    frame,
    [690, 742, 845, 892, 995, 1042, 1145, 1192, 1265],
    [
      railTrackTop - 42,
      railGateCenters[0],
      railGateCenters[0],
      railGateCenters[1],
      railGateCenters[1],
      railGateCenters[2],
      railGateCenters[2],
      railGateCenters[3],
      railTrackBottom + 78,
    ],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.quad),
    }
  );
  const packetProgress = interpolate(
    packetY,
    [railTrackTop - 42, railTrackBottom + 78],
    [0, 1],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // Terminal VERIFIED MERGE state (1260..1500)
  const mergeSpring = spring({
    frame: frame - 1260,
    fps,
    config: SPRING_SNAPPY,
  });
  const mergeActive = interpolate(frame, [1252, 1288], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const mergePulse = (frame >= 1260 ? (frame - 1260) % 90 : 0) / 90;
  const mergeCheckDraw = interpolate(frame, [1272, 1306], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  // Right panel status pill
  const rightStatusLabel =
    frame >= 1260 ? "ALL PASSED" : frame >= 690 ? "VERIFYING" : "STANDBY";
  const rightStatusColor =
    frame >= 1260
      ? COLORS.emerald
      : frame >= 690
      ? COLORS.amber
      : COLORS.cyan;

  // Render subtle spinning radial spokes inside a gear
  const renderGear = (
    spec: GearSpec,
    pathD: string,
    deg: number,
    isFast?: boolean
  ) => {
    const rPitch = (GEAR_MODULE * spec.teeth) / 2;
    const rInner = Math.max(24, rPitch - GEAR_MODULE * 1.9);
    const rHub = Math.max(14, rPitch * 0.24);
    const spokeAngles = Array.from(
      { length: spec.spokes },
      (_, i) => (i * 360) / spec.spokes
    );

    return (
      <g key={spec.id}>
        {/* Ambient gear halo */}
        <circle
          cx={spec.cx}
          cy={spec.cy}
          r={rPitch + GEAR_MODULE * 1.05}
          fill="none"
          stroke={withAlpha(spec.color, isFast ? 0.22 : 0.14)}
          strokeWidth={isFast ? 2.5 : 1.5}
          strokeDasharray={isFast ? "16 10" : "8 12"}
        />
        {isFast && (
          <circle
            cx={spec.cx}
            cy={spec.cy}
            r={rPitch + GEAR_MODULE * 1.38}
            fill="none"
            stroke={withAlpha(spec.glow, 0.25 + 0.15 * Math.sin(frame * 0.14))}
            strokeWidth={1.6}
            strokeDasharray="24 22"
            transform={`rotate(${-deg * 0.65} ${spec.cx} ${spec.cy})`}
          />
        )}

        {/* Rotating gear body */}
        <g transform={`translate(${spec.cx}, ${spec.cy}) rotate(${deg})`}>
          <path
            d={pathD}
            fill={`url(#gear-fill-${spec.id})`}
            stroke={withAlpha(spec.glow, 0.9)}
            strokeWidth={2}
            strokeLinejoin="round"
            filter={`url(#glow-${spec.id})`}
          />
          {/* Pitch circle etched ring */}
          <circle
            cx={0}
            cy={0}
            r={rPitch}
            fill="none"
            stroke={withAlpha(spec.glow, 0.22)}
            strokeWidth={1.1}
            strokeDasharray="5 5"
          />
          {/* Inner recessed cavity */}
          <circle
            cx={0}
            cy={0}
            r={rInner}
            fill={withAlpha(COLORS.bg, 0.84)}
            stroke={withAlpha(spec.color, 0.55)}
            strokeWidth={2}
          />
          {/* Spokes so angular velocity is unmistakably readable */}
          {spokeAngles.map((a) => {
            const rad = (a * Math.PI) / 180;
            const x1 = Math.cos(rad) * rHub;
            const y1 = Math.sin(rad) * rHub;
            const x2 = Math.cos(rad) * rInner;
            const y2 = Math.sin(rad) * rInner;
            return (
              <line
                key={a}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={withAlpha(spec.glow, 0.72)}
                strokeWidth={Math.max(4, spec.teeth * 0.4)}
                strokeLinecap="round"
              />
            );
          })}
          {/* Index tick marker on tooth 0 */}
          <circle
            cx={rInner - 9}
            cy={0}
            r={3.5}
            fill={spec.glow}
          />
          {/* Hub ring */}
          <circle
            cx={0}
            cy={0}
            r={rHub}
            fill={COLORS.bgElevated}
            stroke={spec.glow}
            strokeWidth={2.4}
          />
          <circle cx={0} cy={0} r={rHub * 0.42} fill={spec.color} />
        </g>
      </g>
    );
  };

  // Helper to render packets along a cubic bezier curve
  const renderPackets = (
    curve: { p0: Point2D; p1: Point2D; p2: Point2D; p3: Point2D },
    count: number,
    speed: number,
    color: string,
    glow: string,
    radius: number,
    phaseOffset: number
  ) => {
    const items: React.ReactNode[] = [];
    for (let i = 0; i < count; i++) {
      const raw = (frame * speed + i / count + phaseOffset) % 1;
      const t = raw < 0 ? raw + 1 : raw;
      const pos = evalCubicBezier(curve.p0, curve.p1, curve.p2, curve.p3, t);
      const trailPos = evalCubicBezier(
        curve.p0,
        curve.p1,
        curve.p2,
        curve.p3,
        Math.max(0, t - 0.055)
      );
      const fade =
        t < 0.08 ? t / 0.08 : t > 0.9 ? (1 - t) / 0.1 : 1;

      items.push(
        <g key={`${color}-${i}`} opacity={fade}>
          <line
            x1={trailPos.x}
            y1={trailPos.y}
            x2={pos.x}
            y2={pos.y}
            stroke={glow}
            strokeWidth={radius * 1.4}
            strokeLinecap="round"
            opacity={0.45}
          />
          <circle
            cx={pos.x}
            cy={pos.y}
            r={radius * 2.1}
            fill={withAlpha(color, 0.28)}
          />
          <circle cx={pos.x} cy={pos.y} r={radius} fill={glow} />
        </g>
      );
    }
    return items;
  };

  const pulseDot = 0.55 + 0.45 * Math.sin(frame * 0.16);
  const headerAccent = frame >= 690 ? COLORS.emerald : COLORS.cyan;

  return (
    <ObsidianCanvas accentColor={COLORS.violet} gridOpacity={0.18} showVignette>
      <SceneFade
        durationInFrames={ACTS.act5.durationInFrames}
        fadeInFrames={20}
        fadeOutFrames={24}
      >
        {/* Top Kinetic Header */}
        <div
          style={{
            position: "absolute",
            top: 48,
            left: 0,
            right: 0,
            display: "flex",
            justifyContent: "center",
            pointerEvents: "none",
          }}
        >
          <KineticBadge
            text={ACTS.act5.label}
            size="lg"
            dot
            enterFrame={6}
            color={headerAccent}
          />
        </div>

        {/* Left Half Panel: Smart Gearing Model Gearbox */}
        <div
          style={{
            position: "absolute",
            left: 72,
            top: 148,
            width: 856,
            height: 832,
            borderRadius: 20,
            backgroundColor: COLORS.bgGlass,
            border: `1px solid ${COLORS.borderSubtle}`,
            boxShadow: SHADOWS.card,
            overflow: "hidden",
            opacity: leftEnter,
            transform: `translateY(${(1 - leftEnter) * 20}px)`,
          }}
        >
          {/* Subtle top radial violet/cyan accent glow */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `radial-gradient(640px 260px at 32% 0%, ${withAlpha(
                COLORS.violet,
                0.16
              )}, transparent 70%), radial-gradient(480px 220px at 88% 8%, ${withAlpha(
                COLORS.cyan,
                0.1
              )}, transparent 72%)`,
              pointerEvents: "none",
            }}
          />

          {/* Panel Header Row */}
          <div
            style={{
              position: "absolute",
              top: 22,
              left: 28,
              right: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 18,
                  fontWeight: 800,
                  letterSpacing: "0.14em",
                  color: COLORS.textPrimary,
                }}
              >
                SMART GEARING
              </div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.18em",
                  color: COLORS.textMuted,
                  marginTop: 3,
                }}
              >
                MODEL TIER GEARBOX
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 13px",
                borderRadius: 999,
                backgroundColor: withAlpha(COLORS.emerald, 0.14),
                border: `1px solid ${withAlpha(COLORS.emerald, 0.52)}`,
                fontFamily: FONTS.mono,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.12em",
                color: EMERALD_GLOW,
              }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  backgroundColor: COLORS.emerald,
                  boxShadow: `0 0 10px ${COLORS.emerald}`,
                  opacity: pulseDot,
                }}
              />
              AUTO-ROUTED
            </div>
          </div>

          {/* Gear & Router SVG Stage */}
          <svg
            width={856}
            height={560}
            viewBox="0 0 856 560"
            style={{
              position: "absolute",
              left: 0,
              top: 84,
              overflow: "visible",
            }}
          >
            <defs>
              <filter id="glow-l0" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation="7"
                  floodColor={COLORS.violet}
                  floodOpacity="0.42"
                />
              </filter>
              <filter id="glow-l1" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation="7"
                  floodColor={COLORS.cyan}
                  floodOpacity="0.42"
                />
              </filter>
              <filter
                id="glow-fast"
                x="-35%"
                y="-35%"
                width="170%"
                height="170%"
              >
                <feDropShadow
                  dx="0"
                  dy="0"
                  stdDeviation="8"
                  floodColor={COLORS.emerald}
                  floodOpacity="0.52"
                />
              </filter>
              <radialGradient id="gear-fill-l0" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor={withAlpha(COLORS.violet, 0.34)} />
                <stop offset="100%" stopColor={withAlpha("#1B1438", 0.92)} />
              </radialGradient>
              <radialGradient id="gear-fill-l1" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor={withAlpha(COLORS.cyan, 0.34)} />
                <stop offset="100%" stopColor={withAlpha("#0D2538", 0.92)} />
              </radialGradient>
              <radialGradient id="gear-fill-fast" cx="35%" cy="30%" r="70%">
                <stop offset="0%" stopColor={withAlpha(COLORS.emerald, 0.36)} />
                <stop offset="100%" stopColor={withAlpha("#0D2E29", 0.92)} />
              </radialGradient>
            </defs>

            {/* Routing curves */}
            <path
              d={cubicPathD(
                routes.l0.p0,
                routes.l0.p1,
                routes.l0.p2,
                routes.l0.p3
              )}
              fill="none"
              stroke={withAlpha(COLORS.violet, 0.32)}
              strokeWidth={2}
              strokeDasharray="6 6"
            />
            <path
              d={cubicPathD(
                routes.l1.p0,
                routes.l1.p1,
                routes.l1.p2,
                routes.l1.p3
              )}
              fill="none"
              stroke={withAlpha(COLORS.cyan, 0.32)}
              strokeWidth={2}
              strokeDasharray="6 6"
            />
            <path
              d={cubicPathD(
                routes.fast.p0,
                routes.fast.p1,
                routes.fast.p2,
                routes.fast.p3
              )}
              fill="none"
              stroke={withAlpha(COLORS.emerald, 0.38)}
              strokeWidth={2.2}
              strokeDasharray="7 5"
            />

            {/* Animated task packets flowing from ROUTER */}
            {renderPackets(
              routes.l0,
              1,
              0.0024,
              COLORS.violet,
              COLORS.violetGlow,
              5.2,
              0.12
            )}
            {renderPackets(
              routes.l1,
              3,
              0.0052,
              COLORS.cyan,
              COLORS.cyanGlow,
              4.6,
              0.25
            )}
            {renderPackets(
              routes.fast,
              6,
              0.0098,
              COLORS.emerald,
              EMERALD_GLOW,
              4.2,
              0.0
            )}

            {/* Router intake node */}
            <g>
              <rect
                x={28}
                y={214}
                width={98}
                height={72}
                rx={14}
                fill={withAlpha(COLORS.bgElevated, 0.94)}
                stroke={withAlpha(COLORS.cyan, 0.55)}
                strokeWidth={1.6}
              />
              <circle
                cx={77}
                cy={236}
                r={5.5}
                fill={COLORS.cyan}
                opacity={pulseDot}
              />
              <circle
                cx={77}
                cy={236}
                r={10}
                fill={withAlpha(COLORS.cyan, 0.22)}
              />
              <text
                x={77}
                y={258}
                textAnchor="middle"
                fill={COLORS.textPrimary}
                fontFamily={FONTS.mono}
                fontSize={12}
                fontWeight={800}
                letterSpacing="0.14em"
              >
                ROUTER
              </text>
              <text
                x={77}
                y={274}
                textAnchor="middle"
                fill={COLORS.textMuted}
                fontFamily={FONTS.mono}
                fontSize={9}
                fontWeight={600}
                letterSpacing="0.1em"
              >
                TASK DISPATCH
              </text>
            </g>

            {/* Interlocking gears */}
            {renderGear(gears.g1, gears.path1, deg1)}
            {renderGear(gears.g2, gears.path2, deg2)}
            {renderGear(gears.g3, gears.path3, deg3, true)}

            {/* Callout leader lines */}
            <line
              x1={355}
              y1={56}
              x2={355}
              y2={82}
              stroke={withAlpha(COLORS.violetGlow, 0.6)}
              strokeWidth={1.4}
              strokeDasharray="3 4"
            />
            <line
              x1={530}
              y1={492}
              x2={530}
              y2={434}
              stroke={withAlpha(COLORS.cyanGlow, 0.6)}
              strokeWidth={1.4}
              strokeDasharray="3 4"
            />
            <line
              x1={648}
              y1={112}
              x2={641}
              y2={152}
              stroke={withAlpha(EMERALD_GLOW, 0.65)}
              strokeWidth={1.4}
              strokeDasharray="3 4"
            />

            {/* L0 label pill above g1 */}
            <g>
              <rect
                x={258}
                y={14}
                width={194}
                height={42}
                rx={10}
                fill={withAlpha(COLORS.bgElevated, 0.92)}
                stroke={withAlpha(COLORS.violet, 0.6)}
                strokeWidth={1.4}
              />
              <text
                x={355}
                y={32}
                textAnchor="middle"
                fill={COLORS.violetGlow}
                fontFamily={FONTS.mono}
                fontSize={12}
                fontWeight={800}
                letterSpacing="0.12em"
              >
                {gears.g1.title}
              </text>
              <text
                x={355}
                y={47}
                textAnchor="middle"
                fill={COLORS.textSecondary}
                fontFamily={FONTS.mono}
                fontSize={9.5}
                fontWeight={600}
                letterSpacing="0.12em"
              >
                {gears.g1.subtitle}
              </text>
            </g>

            {/* L1 label pill below g2 */}
            <g>
              <rect
                x={438}
                y={492}
                width={184}
                height={42}
                rx={10}
                fill={withAlpha(COLORS.bgElevated, 0.92)}
                stroke={withAlpha(COLORS.cyan, 0.6)}
                strokeWidth={1.4}
              />
              <text
                x={530}
                y={510}
                textAnchor="middle"
                fill={COLORS.cyanGlow}
                fontFamily={FONTS.mono}
                fontSize={12}
                fontWeight={800}
                letterSpacing="0.12em"
              >
                {gears.g2.title}
              </text>
              <text
                x={530}
                y={525}
                textAnchor="middle"
                fill={COLORS.textSecondary}
                fontFamily={FONTS.mono}
                fontSize={9.5}
                fontWeight={600}
                letterSpacing="0.12em"
              >
                {gears.g2.subtitle}
              </text>
            </g>

            {/* Fast label pill above g3 */}
            <g>
              <rect
                x={566}
                y={70}
                width={216}
                height={42}
                rx={10}
                fill={withAlpha(COLORS.bgElevated, 0.92)}
                stroke={withAlpha(COLORS.emerald, 0.65)}
                strokeWidth={1.4}
              />
              <text
                x={674}
                y={88}
                textAnchor="middle"
                fill={EMERALD_GLOW}
                fontFamily={FONTS.mono}
                fontSize={12}
                fontWeight={800}
                letterSpacing="0.11em"
              >
                {gears.g3.title}
              </text>
              <text
                x={674}
                y={103}
                textAnchor="middle"
                fill={COLORS.textSecondary}
                fontFamily={FONTS.mono}
                fontSize={9.5}
                fontWeight={600}
                letterSpacing="0.12em"
              >
                {gears.g3.subtitle}
              </text>
            </g>
          </svg>

          {/* Bottom Cost / Velocity Telemetry Bar */}
          <div
            style={{
              position: "absolute",
              left: 28,
              right: 28,
              bottom: 24,
              height: 112,
              borderRadius: 14,
              backgroundColor: withAlpha(COLORS.bg, 0.72),
              border: `1px solid ${withAlpha(COLORS.borderSubtle, 0.85)}`,
              padding: "16px 22px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 24,
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              {/* Velocity bar */}
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontFamily: FONTS.mono,
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    marginBottom: 6,
                  }}
                >
                  <span style={{ color: COLORS.textSecondary }}>VELOCITY</span>
                  <span style={{ color: EMERALD_GLOW }}>
                    {Math.round(velocityPct)}%
                  </span>
                </div>
                <div
                  style={{
                    height: 10,
                    borderRadius: 999,
                    backgroundColor: "rgba(255,255,255,0.06)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${velocityPct}%`,
                      height: "100%",
                      borderRadius: 999,
                      background: `linear-gradient(90deg, ${COLORS.cyan}, ${COLORS.emerald})`,
                      boxShadow: `0 0 14px ${withAlpha(COLORS.emerald, 0.6)}`,
                    }}
                  />
                </div>
              </div>

              {/* Token cost bar */}
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontFamily: FONTS.mono,
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: "0.14em",
                    marginBottom: 6,
                  }}
                >
                  <span style={{ color: COLORS.textSecondary }}>
                    TOKEN COST
                  </span>
                  <span style={{ color: COLORS.cyanGlow }}>
                    {Math.round(costPct)}%
                  </span>
                </div>
                <div
                  style={{
                    height: 10,
                    borderRadius: 999,
                    backgroundColor: "rgba(255,255,255,0.06)",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      width: `${costPct}%`,
                      height: "100%",
                      borderRadius: 999,
                      background: `linear-gradient(90deg, ${COLORS.violet}, ${COLORS.cyan})`,
                      boxShadow: `0 0 14px ${withAlpha(COLORS.cyan, 0.5)}`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Right summary pill */}
            <div
              style={{
                flexShrink: 0,
                padding: "12px 16px",
                borderRadius: 12,
                backgroundColor: withAlpha(COLORS.emerald, 0.1),
                border: `1px solid ${withAlpha(COLORS.emerald, 0.42)}`,
                fontFamily: FONTS.mono,
                fontSize: 11.5,
                fontWeight: 800,
                letterSpacing: "0.1em",
                color: EMERALD_GLOW,
                textAlign: "center",
                lineHeight: 1.5,
              }}
            >
              <div>HIGH VELOCITY</div>
              <div style={{ color: COLORS.cyanGlow }}>LOW COST</div>
            </div>
          </div>
        </div>

        {/* Center Bridge Conduit (x: 928..992) */}
        <svg
          width={64}
          height={80}
          viewBox="0 0 64 80"
          style={{
            position: "absolute",
            left: 928,
            top: 500,
            overflow: "visible",
            pointerEvents: "none",
          }}
        >
          <line
            x1={0}
            y1={40}
            x2={64}
            y2={40}
            stroke={withAlpha(COLORS.cyan, 0.25 + 0.55 * bridgeGlow)}
            strokeWidth={3}
          />
          <line
            x1={0}
            y1={40}
            x2={64}
            y2={40}
            stroke={COLORS.cyanGlow}
            strokeWidth={6}
            opacity={bridgeGlow * 0.28}
          />
          <circle
            cx={2}
            cy={40}
            r={4.5}
            fill={COLORS.cyanGlow}
            opacity={0.45 + 0.55 * bridgeGlow}
          />
          <circle
            cx={62}
            cy={40}
            r={4.5}
            fill={bridgeGlow > 0.6 ? EMERALD_GLOW : COLORS.cyan}
            opacity={0.45 + 0.55 * bridgeGlow}
          />
          {bridgePulseVisible && (
            <g>
              <rect
                x={bridgePulseT * 64 - 28}
                y={12}
                width={56}
                height={20}
                rx={6}
                fill={COLORS.bgElevated}
                stroke={COLORS.cyanGlow}
                strokeWidth={1.3}
              />
              <text
                x={bridgePulseT * 64}
                y={26}
                textAnchor="middle"
                fill={COLORS.cyanGlow}
                fontFamily={FONTS.mono}
                fontSize={10}
                fontWeight={800}
                letterSpacing="0.08em"
              >
                PR #42
              </text>
              <circle
                cx={bridgePulseT * 64}
                cy={40}
                r={10}
                fill={withAlpha(COLORS.cyanGlow, 0.35)}
              />
              <circle
                cx={bridgePulseT * 64}
                cy={40}
                r={5}
                fill={COLORS.cyanGlow}
              />
            </g>
          )}
        </svg>

        {/* Right Half Panel: Safety Rails Verification Pipeline */}
        <div
          style={{
            position: "absolute",
            left: 992,
            top: 148,
            width: 856,
            height: 832,
            borderRadius: 20,
            backgroundColor: COLORS.bgGlass,
            border: `1px solid ${interpolateColors(
              railsActive,
              [0, 1],
              [withAlpha(COLORS.cyan, 0.16), COLORS.borderCyan]
            )}`,
            boxShadow: SHADOWS.card,
            overflow: "hidden",
            opacity: rightEnter * railsOpacity,
            transform: `translateY(${(1 - rightEnter) * 20}px)`,
          }}
        >
          {/* Subtle top radial cyan/emerald accent glow */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `radial-gradient(640px 240px at 68% 0%, ${withAlpha(
                frame >= 1260 ? COLORS.emerald : COLORS.cyan,
                0.15
              )}, transparent 70%)`,
              pointerEvents: "none",
            }}
          />

          {/* Panel Header Row */}
          <div
            style={{
              position: "absolute",
              top: 22,
              left: 28,
              right: 28,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 18,
                  fontWeight: 800,
                  letterSpacing: "0.14em",
                  color: COLORS.textPrimary,
                }}
              >
                SAFETY RAILS
              </div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 11,
                  fontWeight: 600,
                  letterSpacing: "0.18em",
                  color: COLORS.textMuted,
                  marginTop: 3,
                }}
              >
                VERIFICATION PIPELINE
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 13px",
                borderRadius: 999,
                backgroundColor: withAlpha(rightStatusColor, 0.14),
                border: `1px solid ${withAlpha(rightStatusColor, 0.52)}`,
                fontFamily: FONTS.mono,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.12em",
                color: rightStatusColor,
              }}
            >
              <span
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: "50%",
                  backgroundColor: rightStatusColor,
                  boxShadow: `0 0 10px ${rightStatusColor}`,
                  opacity: frame >= 690 && frame < 1260 ? pulseDot : 1,
                }}
              />
              {rightStatusLabel}
            </div>
          </div>

          {/* Vertical Rail Track + Animated PR #42 Packet */}
          <svg
            width={160}
            height={580}
            viewBox="0 0 160 580"
            style={{
              position: "absolute",
              left: 28,
              top: 0,
              overflow: "visible",
              pointerEvents: "none",
            }}
          >
            {/* Base track line */}
            <line
              x1={76}
              y1={railTrackTop - 42}
              x2={76}
              y2={railTrackBottom + 86}
              stroke={withAlpha(COLORS.cyan, 0.22)}
              strokeWidth={4}
              strokeLinecap="round"
            />
            {/* Illuminated progress line */}
            <line
              x1={76}
              y1={railTrackTop - 42}
              x2={76}
              y2={railTrackTop - 42 + (railTrackBottom + 86 - (railTrackTop - 42)) * packetProgress}
              stroke={frame >= 1260 ? COLORS.emerald : COLORS.cyanGlow}
              strokeWidth={4}
              strokeLinecap="round"
            />
            {/* Moving PR #42 packet on rail */}
            {frame >= 690 && frame < 1272 && (
              <g>
                <circle
                  cx={76}
                  cy={packetY}
                  r={12}
                  fill={withAlpha(COLORS.cyanGlow, 0.28)}
                />
                <circle cx={76} cy={packetY} r={5.5} fill={COLORS.cyanGlow} />
                <rect
                  x={6}
                  y={packetY - 11}
                  width={56}
                  height={22}
                  rx={6}
                  fill={COLORS.bgElevated}
                  stroke={COLORS.cyanGlow}
                  strokeWidth={1.3}
                />
                <text
                  x={34}
                  y={packetY + 4}
                  textAnchor="middle"
                  fill={COLORS.cyanGlow}
                  fontFamily={FONTS.mono}
                  fontSize={10}
                  fontWeight={800}
                  letterSpacing="0.06em"
                >
                  PR #42
                </text>
              </g>
            )}
          </svg>

          {/* 4 Sequential Holographic Gate Cards */}
          {GATES.map((gate, i) => {
            const centerY = railGateCenters[i];
            const isChecking =
              frame >= gate.activeStart && frame < gate.passFrame;
            const isPassed = frame >= gate.passFrame;
            const checkDraw = interpolate(
              frame,
              [gate.passFrame, gate.passFrame + 24],
              [1, 0],
              {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: Easing.out(Easing.cubic),
              }
            );
            const passFlash = interpolate(
              frame,
              [gate.passFrame, gate.passFrame + 10, gate.passFrame + 42],
              [0, 1, 0],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
            );

            const accent = isPassed
              ? COLORS.emerald
              : isChecking
              ? COLORS.cyanGlow
              : COLORS.textMuted;
            const statusText = isPassed
              ? "PASS"
              : isChecking
              ? "CHECKING"
              : "QUEUED";

            return (
              <div
                key={gate.index}
                style={{
                  position: "absolute",
                  left: 148,
                  right: 28,
                  top: centerY - 46,
                  height: 92,
                  borderRadius: 14,
                  backgroundColor: isPassed
                    ? withAlpha("#0A241E", 0.72)
                    : isChecking
                    ? withAlpha("#0A1D2C", 0.85)
                    : withAlpha(COLORS.bg, 0.56),
                  border: `1px solid ${withAlpha(
                    accent,
                    isPassed ? 0.65 : isChecking ? 0.75 : 0.22
                  )}`,
                  boxShadow: isPassed
                    ? `0 0 ${18 + passFlash * 24}px ${withAlpha(
                        COLORS.emerald,
                        0.16 + passFlash * 0.28
                      )}`
                    : isChecking
                    ? `0 0 22px ${withAlpha(COLORS.cyan, 0.22)}`
                    : "none",
                  display: "flex",
                  alignItems: "center",
                  padding: "0 22px",
                  gap: 18,
                  boxSizing: "border-box",
                  overflow: "visible",
                }}
              >
                {/* Pass flash sheen */}
                {passFlash > 0.01 && (
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      borderRadius: 14,
                      background: `linear-gradient(90deg, transparent, ${withAlpha(
                        COLORS.emerald,
                        passFlash * 0.22
                      )}, transparent)`,
                      pointerEvents: "none",
                    }}
                  />
                )}

                {/* Rail node circle positioned cleanly inside rail track */}
                <svg
                  width={44}
                  height={44}
                  viewBox="0 0 44 44"
                  style={{
                    position: "absolute",
                    left: -66,
                    top: 24,
                    overflow: "visible",
                  }}
                >
                  <circle
                    cx={22}
                    cy={22}
                    r={18}
                    fill={COLORS.bgElevated}
                    stroke={withAlpha(
                      accent,
                      isPassed || isChecking ? 0.95 : 0.35
                    )}
                    strokeWidth={2.2}
                  />
                  {isChecking && (
                    <circle
                      cx={22}
                      cy={22}
                      r={24}
                      fill="none"
                      stroke={withAlpha(COLORS.cyanGlow, 0.45 * pulseDot)}
                      strokeWidth={1.6}
                    />
                  )}
                  {isPassed ? (
                    <path
                      d="M 13.5 22.5 L 19.5 28.5 L 31 15.5"
                      fill="none"
                      stroke={EMERALD_GLOW}
                      strokeWidth={3.2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray={30}
                      strokeDashoffset={30 * checkDraw}
                    />
                  ) : (
                    <circle
                      cx={22}
                      cy={22}
                      r={isChecking ? 6 : 4}
                      fill={accent}
                      opacity={isChecking ? pulseDot : 0.5}
                    />
                  )}
                </svg>

                {/* Monospace index */}
                <div
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 22,
                    fontWeight: 800,
                    color: isPassed
                      ? EMERALD_GLOW
                      : isChecking
                      ? COLORS.cyanGlow
                      : withAlpha(COLORS.textMuted, 0.65),
                    letterSpacing: "0.06em",
                    width: 40,
                    flexShrink: 0,
                  }}
                >
                  {gate.index}
                </div>

                {/* Gate title & subtitle */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 16,
                      fontWeight: 800,
                      letterSpacing: "0.1em",
                      color:
                        isPassed || isChecking
                          ? COLORS.textPrimary
                          : COLORS.textSecondary,
                    }}
                  >
                    {gate.title}
                  </div>
                  <div
                    style={{
                      fontFamily: FONTS.sans,
                      fontSize: 13.5,
                      color: COLORS.textSecondary,
                      marginTop: 4,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {gate.subtitle}
                  </div>
                </div>

                {/* Right status badge */}
                <div
                  style={{
                    padding: "6px 14px",
                    borderRadius: 999,
                    backgroundColor: withAlpha(
                      accent,
                      isPassed ? 0.16 : isChecking ? 0.14 : 0.08
                    ),
                    border: `1px solid ${withAlpha(
                      accent,
                      isPassed ? 0.65 : isChecking ? 0.6 : 0.25
                    )}`,
                    fontFamily: FONTS.mono,
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: "0.12em",
                    color: isPassed
                      ? EMERALD_GLOW
                      : isChecking
                      ? COLORS.cyanGlow
                      : COLORS.textMuted,
                    flexShrink: 0,
                  }}
                >
                  {statusText}
                </div>
              </div>
            );
          })}

          {/* Terminal VERIFIED MERGE Badge */}
          <div
            style={{
              position: "absolute",
              left: 28,
              right: 28,
              bottom: 24,
              height: 112,
              borderRadius: 16,
              backgroundColor:
                mergeActive > 0
                  ? withAlpha("#06261E", 0.92)
                  : withAlpha(COLORS.bg, 0.56),
              border: `1.5px solid ${interpolateColors(
                mergeActive,
                [0, 1],
                [withAlpha(COLORS.cyan, 0.2), withAlpha(COLORS.emerald, 0.85)]
              )}`,
              boxShadow:
                mergeActive > 0.1
                  ? `0 0 ${32 * mergeActive}px ${withAlpha(
                      COLORS.emerald,
                      0.45 * mergeActive
                    )}, inset 0 0 ${24 * mergeActive}px ${withAlpha(
                      COLORS.emerald,
                      0.14 * mergeActive
                    )}`
                  : "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 20,
              overflow: "hidden",
              transform: `scale(${0.98 + 0.02 * mergeSpring})`,
            }}
          >
            {/* Expanding pulse ring when active */}
            {frame >= 1260 && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  borderRadius: 16,
                  border: `2px solid ${withAlpha(
                    EMERALD_GLOW,
                    (1 - mergePulse) * 0.55
                  )}`,
                  transform: `scale(${1 + mergePulse * 0.04})`,
                  pointerEvents: "none",
                }}
              />
            )}

            {/* Shield-checkmark geometric icon */}
            <svg width={52} height={52} viewBox="0 0 52 52">
              <path
                d="M26 4 L44 11 V26 C44 37 36.2 44.5 26 48 C15.8 44.5 8 37 8 26 V11 Z"
                fill={
                  mergeActive > 0
                    ? withAlpha(COLORS.emerald, 0.18 * mergeActive)
                    : "none"
                }
                stroke={
                  mergeActive > 0 ? EMERALD_GLOW : withAlpha(COLORS.textMuted, 0.45)
                }
                strokeWidth={2.6}
                strokeLinejoin="round"
              />
              <path
                d="M 17.5 26.5 L 23.5 32.5 L 35 19.5"
                fill="none"
                stroke={
                  mergeActive > 0 ? EMERALD_GLOW : withAlpha(COLORS.textMuted, 0.35)
                }
                strokeWidth={3.4}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={34}
                strokeDashoffset={frame >= 1260 ? 34 * mergeCheckDraw : 0}
              />
            </svg>

            <div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 28,
                  fontWeight: 900,
                  letterSpacing: "0.14em",
                  color:
                    mergeActive > 0
                      ? COLORS.textPrimary
                      : withAlpha(COLORS.textMuted, 0.65),
                  textShadow:
                    mergeActive > 0.2
                      ? `0 0 24px ${withAlpha(COLORS.emerald, 0.55 * mergeActive)}`
                      : "none",
                }}
              >
                VERIFIED MERGE
              </div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: "0.2em",
                  color:
                    mergeActive > 0
                      ? EMERALD_GLOW
                      : withAlpha(COLORS.textMuted, 0.45),
                  marginTop: 4,
                }}
              >
                PR #42 · MAIN
              </div>
            </div>
          </div>
        </div>
      </SceneFade>
    </ObsidianCanvas>
  );
};
