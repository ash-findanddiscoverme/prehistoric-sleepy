import React from "react";
import { Img, interpolate, useCurrentFrame } from "remotion";
import { MotionContainer, type MotionPreset } from "./motion-presets";

interface NarratedSceneProps {
  imageSrc: string;
  durationInFrames: number;
  motionPreset?: MotionPreset;
  fadeInFrames?: number;
  fadeOutFrames?: number;
}

export const NarratedScene: React.FC<NarratedSceneProps> = ({
  imageSrc,
  durationInFrames,
  motionPreset = "slow-zoom-in",
  fadeInFrames = 12,
  fadeOutFrames = 12,
}) => {
  const frame = useCurrentFrame();

  const opacity = interpolate(
    frame,
    [0, fadeInFrames, durationInFrames - fadeOutFrames, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  return (
    <div style={{ position: "absolute", inset: 0, opacity }}>
      <MotionContainer preset={motionPreset} durationInFrames={durationInFrames}>
        <div style={{ position: "absolute", inset: 0, backgroundColor: "#0a0a0f" }}>
          {imageSrc ? (
            <Img
              src={imageSrc}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <div
              style={{
                width: "100%",
                height: "100%",
                background: "linear-gradient(135deg, #0a0a0f 0%, #1a1b2e 50%, #0f1018 100%)",
              }}
            />
          )}
        </div>
      </MotionContainer>
    </div>
  );
};
