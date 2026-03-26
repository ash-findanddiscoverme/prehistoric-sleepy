import React from "react";
import { MotionPreset, getPresetForScene } from "../motion-utils";
export type { MotionPreset };
export { getPresetForScene };
import { interpolate, useCurrentFrame } from "remotion";

// ─── Motion Preset Types ─────────────────────────────────────────


// ─── Motion Container ────────────────────────────────────────────
// Wraps children with a subtle, smooth camera motion.

interface MotionContainerProps {
  preset: MotionPreset;
  durationInFrames: number;
  children: React.ReactNode;
}

export const MotionContainer: React.FC<MotionContainerProps> = ({
  preset,
  durationInFrames,
  children,
}) => {
  const frame = useCurrentFrame();
  const progress = frame / Math.max(1, durationInFrames - 1);

  const transform = getTransform(preset, progress);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          // Slightly oversized to allow pan/zoom without revealing edges
          inset: preset === "static" ? 0 : "-5%",
          width: preset === "static" ? "100%" : "110%",
          height: preset === "static" ? "100%" : "110%",
          transform,
          transformOrigin: "center center",
          willChange: "transform",
        }}
      >
        {children}
      </div>
    </div>
  );
};

// ─── Transform Calculation ───────────────────────────────────────

function getTransform(preset: MotionPreset, progress: number): string {
  switch (preset) {
    case "slow-zoom-in": {
      // Scale from 1.0 to 1.08 — very subtle
      const scale = interpolate(progress, [0, 1], [1.0, 1.08], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      return `scale(${scale})`;
    }

    case "slow-zoom-out": {
      // Scale from 1.08 to 1.0 — gentle pull back
      const scale = interpolate(progress, [0, 1], [1.08, 1.0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      return `scale(${scale})`;
    }

    case "pan-left": {
      // Translate from right to left
      const tx = interpolate(progress, [0, 1], [2, -2], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      return `translateX(${tx}%)`;
    }

    case "pan-right": {
      // Translate from left to right
      const tx = interpolate(progress, [0, 1], [-2, 2], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      return `translateX(${tx}%)`;
    }

    case "drift-up": {
      // Gentle upward drift
      const ty = interpolate(progress, [0, 1], [1.5, -1.5], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      // Combine with very subtle zoom for parallax feel
      const scale = interpolate(progress, [0, 1], [1.0, 1.03], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      return `translateY(${ty}%) scale(${scale})`;
    }

    case "static":
    default:
      return "none";
  }
}

// ─── Preset Sequencer ────────────────────────────────────────────
// Deterministically assigns motion presets to scenes for visual variety.

