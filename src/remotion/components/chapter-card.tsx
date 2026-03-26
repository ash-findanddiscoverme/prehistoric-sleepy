import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Fade } from "./fade";

// ─── ChapterCard ─────────────────────────────────────────────────
// Brief title card between scene groups (optional chapter markers).

interface ChapterCardProps {
  chapterNumber: number;
  title: string;
  durationInFrames: number;
}

export const ChapterCard: React.FC<ChapterCardProps> = ({
  chapterNumber,
  title,
  durationInFrames,
}) => {
  const frame = useCurrentFrame();

  const numberOpacity = interpolate(frame, [8, 25], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const titleOpacity = interpolate(frame, [20, 40], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const titleY = interpolate(frame, [20, 40], [12, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <Fade durationInFrames={durationInFrames} fadeInFrames={8} fadeOutFrames={15}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(180deg, #0a0a0f 0%, #141520 100%)",
          fontFamily: "'Lora', 'Georgia', serif",
          color: "#e2e4ec",
        }}
      >
        {/* Chapter number */}
        <span
          style={{
            fontSize: 16,
            fontFamily: "'Raleway', 'Helvetica Neue', sans-serif",
            fontWeight: 300,
            letterSpacing: "0.2em",
            textTransform: "uppercase",
            color: "#c9a96e",
            opacity: numberOpacity,
            marginBottom: 16,
          }}
        >
          Chapter {chapterNumber}
        </span>

        {/* Title */}
        <h2
          style={{
            fontSize: 48,
            fontWeight: 400,
            opacity: titleOpacity,
            transform: `translateY(${titleY}px)`,
            textAlign: "center",
            maxWidth: "70%",
            lineHeight: 1.3,
          }}
        >
          {title}
        </h2>
      </div>
    </Fade>
  );
};
