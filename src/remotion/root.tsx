import React from "react";
import { Composition } from "remotion";
import { NarratedVideo } from "./compositions/prehistoric-video";
import { videoPropsSchema, calculateTotalFrames, type VideoProps } from "./types";

const defaultProps: VideoProps = {
  projectId: "preview",
  title: "Sample Video",
  tone: "calm",
  audioPath: undefined,
  audioDurationMs: 0,
  introDurationSec: 0,
  endingDurationSec: 5,
  fps: 30,
  width: 1920,
  height: 1080,
  credits: "Created with Video Creator",
  scenes: [
    {
      id: "preview-1",
      order: 0,
      title: "The Ancient Landscape",
      narration: "Two hundred million years ago, the world looked nothing like it does today.",
      imagePath: undefined,
      startMs: 0,
      endMs: 30000,
      motionPreset: "slow-zoom-in",
      transitionType: "crossfade",
    },
  ],
};

export const Root: React.FC = () => {
  return (
    <>
      <Composition
        id="NarratedVideo"
        component={NarratedVideo}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
        schema={videoPropsSchema}
        defaultProps={defaultProps}
        calculateMetadata={async ({ props }) => {
          return {
            durationInFrames: calculateTotalFrames(props),
            fps: props.fps,
            width: props.width,
            height: props.height,
          };
        }}
      />

      <Composition
        id="NarratedVideo-Draft"
        component={NarratedVideo}
        durationInFrames={300}
        fps={24}
        width={1280}
        height={720}
        schema={videoPropsSchema}
        defaultProps={{ ...defaultProps, fps: 24, width: 1280, height: 720 }}
        calculateMetadata={async ({ props }) => {
          return {
            durationInFrames: calculateTotalFrames(props),
            fps: props.fps,
            width: props.width,
            height: props.height,
          };
        }}
      />
    </>
  );
};
