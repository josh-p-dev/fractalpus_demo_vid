import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, SPRING_TENTACLE } from "../theme/tokens";
import { VIDEO_HEIGHT, VIDEO_WIDTH } from "../types/storyboard";

export interface TentacleEdgeProps {
  from: { x: number; y: number };
  to: { x: number; y: number };
  color?: string;
  enterFrame?: number;
  drawDuration?: number;
  strokeWidth?: number;
  pulseCount?: number;
  pulseSpeed?: number;
  curvature?: number;
  opacity?: number;
  dashed?: boolean;
}

const cubicBezier = (
  t: number,
  p0: number,
  p1: number,
  p2: number,
  p3: number
): number => {
  const mt = 1 - t;
  return (
    mt * mt * mt * p0 +
    3 * mt * mt * t * p1 +
    3 * mt * t * t * p2 +
    t * t * t * p3
  );
};

const toIdToken = (value: number): string => {
  const rounded = Math.round(value * 10);
  return rounded < 0 ? `n${Math.abs(rounded)}` : `${rounded}`;
};

export const TentacleEdge: React.FC<TentacleEdgeProps> = ({
  from,
  to,
  color = COLORS.cyan,
  enterFrame = 0,
  drawDuration = 30,
  strokeWidth = 2.5,
  pulseCount = 2,
  pulseSpeed = 0.012,
  curvature = 0.45,
  opacity = 0.85,
  dashed = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const isHorizontal = Math.abs(dx) >= Math.abs(dy);

  const cp1 = isHorizontal
    ? { x: from.x + dx * curvature, y: from.y }
    : { x: from.x, y: from.y + dy * curvature };
  const cp2 = isHorizontal
    ? { x: to.x - dx * curvature, y: to.y }
    : { x: to.x, y: to.y - dy * curvature };

  const pathD = `M ${from.x} ${from.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${to.x} ${to.y}`;

  const entered = frame >= enterFrame;
  const localFrame = Math.max(0, frame - enterFrame);
  const safeDuration = Math.max(1, drawDuration);

  const springReveal = entered
    ? spring({
        frame: localFrame,
        fps,
        config: SPRING_TENTACLE,
        durationInFrames: safeDuration,
      })
    : 0;

  const progress = interpolate(springReveal, [0, 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const maskId = `tentacle-mask-${toIdToken(from.x)}-${toIdToken(from.y)}-${toIdToken(to.x)}-${toIdToken(to.y)}-${toIdToken(curvature)}-${toIdToken(enterFrame)}-${toIdToken(strokeWidth)}`;
  const glowStrokeWidth = strokeWidth * 2.6;
  const dashPattern = `${strokeWidth * 3.5} ${strokeWidth * 2.8}`;
  const dashOffset = 1000 * (1 - progress);

  const safePulseCount = Math.max(0, Math.floor(pulseCount));
  const pulses = entered
    ? Array.from({ length: safePulseCount }, (_, idx) => {
        const offset = idx / Math.max(1, safePulseCount);
        const rawT = (localFrame * pulseSpeed + offset) % 1;
        const t = rawT < 0 ? rawT + 1 : rawT;
        const visible = t <= progress && progress > 0.05;
        const px = cubicBezier(t, from.x, cp1.x, cp2.x, to.x);
        const py = cubicBezier(t, from.y, cp1.y, cp2.y, to.y);
        const edgeFade = interpolate(t, [0, 0.08, 0.92, 1], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        return {
          key: `pulse-${idx}`,
          x: px,
          y: py,
          opacity: visible ? edgeFade * opacity : 0,
        };
      })
    : [];

  return (
    <svg
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
      viewBox={`0 0 ${VIDEO_WIDTH} ${VIDEO_HEIGHT}`}
      style={{
        position: "absolute",
        inset: 0,
        width: VIDEO_WIDTH,
        height: VIDEO_HEIGHT,
        pointerEvents: "none",
        overflow: "visible",
      }}
    >
      {dashed && (
        <defs>
          <mask id={maskId}>
            <path
              d={pathD}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={glowStrokeWidth + 6}
              strokeLinecap="round"
              pathLength={1000}
              strokeDasharray={1000}
              strokeDashoffset={dashOffset}
            />
          </mask>
        </defs>
      )}

      <g mask={dashed ? `url(#${maskId})` : undefined}>
        <path
          d={pathD}
          fill="none"
          stroke={color}
          strokeWidth={glowStrokeWidth}
          strokeLinecap="round"
          strokeOpacity={opacity * 0.22}
          strokeDasharray={dashed ? dashPattern : 1000}
          strokeDashoffset={dashed ? undefined : dashOffset}
          pathLength={dashed ? undefined : 1000}
        />
        <path
          d={pathD}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeOpacity={opacity}
          strokeDasharray={dashed ? dashPattern : 1000}
          strokeDashoffset={dashed ? undefined : dashOffset}
          pathLength={dashed ? undefined : 1000}
        />
      </g>

      {pulses.map(
        (p) =>
          p.opacity > 0 && (
            <g key={p.key} opacity={p.opacity}>
              <circle
                cx={p.x}
                cy={p.y}
                r={strokeWidth * 2.8}
                fill={color}
                fillOpacity={0.28}
              />
              <circle
                cx={p.x}
                cy={p.y}
                r={strokeWidth * 1.4}
                fill="#FFFFFF"
              />
            </g>
          )
      )}
    </svg>
  );
};
