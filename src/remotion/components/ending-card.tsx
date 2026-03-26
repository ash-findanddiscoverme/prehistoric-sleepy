import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Fade } from "./fade";

// ─── EndingCard ──────────────────────────────────────────────────
// Closing card with a gentle fade to black and optional credits.

interface EndingCardProps {
  title: string;
  durationInFrames: number;
  credits?: string;
}

export const EndingCard: React.FC<EndingCardProps> = ({
  title,
  durationInFrames,
  credits,
}) => {
  const frame = useCurrentFrame();

  const textOpacity = interpolate(frame, [20, 45], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const textY = interpolate(frame, [20, 45], [15, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const creditsOpacity = interpolate(frame, [50, 70], [0, 0.6], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const lineWidth = interpolate(frame, [25, 55], [0, 120], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <Fade durationInFrames={durationInFrames} fadeInFrames={15} fadeOutFrames={30}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(180deg, #0a0a0f 0%, #020203 100%)",
          fontFamily: "'Lora', 'Georgia', serif",
          color: "#e2e4ec",
        }}
      >
        {/* Thank you text */}
        <p
          style={{
            fontSize: 20,
            fontFamily: "'Raleway', 'Helvetica Neue', sans-serif",
            fontWeight: 300,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            color: "#9da2b5",
            opacity: textOpacity,
            marginBottom: 20,
          }}
        >
          Thank you for watching
        </p>

        {/* Title */}
        <h2
          style={{
            fontSize: 44,
            fontWeight: 400,
            opacity: textOpacity,
            transform: `translateY(${textY}px)`,
            textAlign: "center",
            maxWidth: "70%",
            lineHeight: 1.3,
          }}
        >
          {title}
        </h2>

        {/* Decorative line */}
        <div
          style={{
            width: lineWidth,
            height: 1,
            backgroundColor: "#c9a96e",
            opacity: 0.4,
            marginTop: 24,
            marginBottom: 24,
          }}
        />

        {/* Credits */}
        {credits && (
          <p
            style={{
              fontSize: 16,
              fontFamily: "'Raleway', 'Helvetica Neue', sans-serif",
              fontWeight: 300,
              color: "#737994",
              opacity: creditsOpacity,
              textAlign: "center",
              maxWidth: "60%",
              lineHeight: 1.6,
            }}
          >
            {credits}
          </p>
        )}
      </div>
    </Fade>
  );
};
