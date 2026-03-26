import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Fade } from "./fade";

// ─── IntroCard ───────────────────────────────────────────────────
// Opening title card with project title, title, and a slow fade-in.
// Designed for calm, premium, video aesthetic.

interface IntroCardProps {
  title: string;
  tone: string;
  durationInFrames: number;
}

export const IntroCard: React.FC<IntroCardProps> = ({
  title,
  tone,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();

  // Staggered element reveals
  const titleOpacity = interpolate(frame, [20, 50], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const titleY = interpolate(frame, [20, 50], [20, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const subtitleOpacity = interpolate(frame, [50, 75], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const lineWidth = interpolate(frame, [30, 70], [0, 200], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <Fade durationInFrames={durationInFrames} fadeInFrames={10} fadeOutFrames={20}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(180deg, #020203 0%, #0a0a0f 40%, #0f1018 100%)",
          fontFamily: "'Lora', 'Georgia', serif",
          color: "#e2e4ec",
        }}
      >
        {/* Title */}
        <h1
          style={{
            fontSize: 64,
            fontWeight: 400,
            letterSpacing: "0.02em",
            opacity: titleOpacity,
            transform: `translateY(${titleY}px)`,
            textAlign: "center",
            maxWidth: "80%",
            lineHeight: 1.2,
          }}
        >
          {title}
        </h1>

        {/* Decorative line */}
        <div
          style={{
            width: lineWidth,
            height: 1,
            backgroundColor: "#c9a96e",
            opacity: 0.6,
            marginTop: 24,
            marginBottom: 24,
          }}
        />

        {/* Subtitle */}
        <p
          style={{
            fontSize: 24,
            fontFamily: "'Raleway', 'Helvetica Neue', sans-serif",
            fontWeight: 300,
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            opacity: subtitleOpacity,
            color: "#9da2b5",
          }}
        >
          {tone === "educational" ? " · Educational" : ""}
        </p>
      </div>
    </Fade>
  );
};
