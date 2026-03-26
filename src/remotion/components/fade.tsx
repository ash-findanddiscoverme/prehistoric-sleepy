import React from "react";
import { interpolate, useCurrentFrame } from "remotion";

// ─── Fade Wrapper ────────────────────────────────────────────────
// Applies fade-in and fade-out to children based on frame position.

interface FadeProps {
  durationInFrames: number;
  /** Fade-in duration in frames (default 15 = 0.5s at 30fps) */
  fadeInFrames?: number;
  /** Fade-out duration in frames (default 15 = 0.5s at 30fps) */
  fadeOutFrames?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

export const Fade: React.FC<FadeProps> = ({
  durationInFrames,
  fadeInFrames = 15,
  fadeOutFrames = 15,
  children,
  style,
}) => {
  const frame = useCurrentFrame();

  const opacity = interpolate(
    frame,
    [0, fadeInFrames, durationInFrames - fadeOutFrames, durationInFrames],
    [0, 1, 1, 0],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    }
  );

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        opacity,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
