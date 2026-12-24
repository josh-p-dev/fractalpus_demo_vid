import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";

export interface SceneFadeProps {
  children: React.ReactNode;
  durationInFrames: number;
  fadeInFrames?: number;
  fadeOutFrames?: number;
  style?: React.CSSProperties;
}

export const SceneFade: React.FC<SceneFadeProps> = ({
  children,
  durationInFrames,
  fadeInFrames = 18,
  fadeOutFrames = 18,
  style,
}) => {
  const frame = useCurrentFrame();

  const safeDuration = Math.max(1, durationInFrames);
  const rawIn = Math.max(0, fadeInFrames);
  const rawOut = Math.max(0, fadeOutFrames);
  const totalFade = rawIn + rawOut;

  const effIn = totalFade > safeDuration ? (rawIn / totalFade) * safeDuration : rawIn;
  const effOut = totalFade > safeDuration ? (rawOut / totalFade) * safeDuration : rawOut;

  const clamp = {
    extrapolateLeft: "clamp" as const,
    extrapolateRight: "clamp" as const,
  };

  const fadeInOpacity =
    effIn > 0 ? interpolate(frame, [0, effIn], [0, 1], clamp) : 1;
  const fadeOutOpacity =
    effOut > 0
      ? interpolate(frame, [safeDuration - effOut, safeDuration], [1, 0], clamp)
      : 1;
  const opacity = Math.min(fadeInOpacity, fadeOutOpacity);

  const scaleIn =
    effIn > 0 ? interpolate(frame, [0, effIn], [0.985, 1], clamp) : 1;
  const scaleOut =
    effOut > 0
      ? interpolate(frame, [safeDuration - effOut, safeDuration], [1, 1.01], clamp)
      : 1;
  const scale = scaleIn < 1 ? scaleIn : scaleOut;

  return (
    <AbsoluteFill
      style={{
        opacity,
        transform: `scale(${scale})`,
        transformOrigin: "center center",
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};
