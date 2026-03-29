import React from "react";
import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useVideoConfig,
} from "remotion";
import { NarratedScene } from "../components/narrated-scene";
import { EndingCard } from "../components/ending-card";
import { getPresetForScene, type MotionPreset } from "../components/motion-presets";
import { type VideoProps, msToFrames, secToFrames } from "../types";

const CROSSFADE_FRAMES = 12;

export const NarratedVideo: React.FC<VideoProps> = (props) => {
  const { fps } = useVideoConfig();
  const { title, audioPath, audioDurationMs, scenes, credits } = props;

  const endingDuration = secToFrames(props.endingDurationSec, fps);

  const audioDurationFrames = audioDurationMs > 0
    ? msToFrames(audioDurationMs, fps)
    : scenes.length > 0
      ? msToFrames(scenes[scenes.length - 1].endMs, fps)
      : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0a0a0f" }}>
      {scenes.map((scene, i) => {
        const startFrame = msToFrames(scene.startMs, fps);
        const nextSceneStart = i < scenes.length - 1
          ? msToFrames(scenes[i + 1].startMs, fps)
          : audioDurationFrames;
        const durationFrames = nextSceneStart - startFrame;
        const motionPreset = (scene.motionPreset as MotionPreset) || getPresetForScene(i);

        const isFirst = i === 0;
        const fadeIn = isFirst ? CROSSFADE_FRAMES * 2 : CROSSFADE_FRAMES;

        return (
          <Sequence
            key={scene.id}
            from={Math.max(0, startFrame - (isFirst ? 0 : CROSSFADE_FRAMES))}
            durationInFrames={durationFrames + (isFirst ? 0 : CROSSFADE_FRAMES) + CROSSFADE_FRAMES}
            name={"scene-" + scene.order}
          >
            <NarratedScene
              imageSrc={scene.imagePath ? staticFile(scene.imagePath) : ""}
              durationInFrames={durationFrames + (isFirst ? 0 : CROSSFADE_FRAMES) + CROSSFADE_FRAMES}
              motionPreset={motionPreset}
              fadeInFrames={fadeIn}
              fadeOutFrames={CROSSFADE_FRAMES}
            />
          </Sequence>
        );
      })}

      {endingDuration > 0 && (
        <Sequence
          from={audioDurationFrames - CROSSFADE_FRAMES}
          durationInFrames={endingDuration + CROSSFADE_FRAMES}
          name="ending"
        >
          <EndingCard title={title} durationInFrames={endingDuration + CROSSFADE_FRAMES} credits={credits} />
        </Sequence>
      )}

      {audioPath && (
        <Sequence from={0} name="narration-audio">
          <Audio src={staticFile(audioPath)} volume={1} />
        </Sequence>
      )}
    </AbsoluteFill>
  );
};
