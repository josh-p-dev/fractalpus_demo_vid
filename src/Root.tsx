import React from "react";
import { Composition } from "remotion";
import { ACT_COMPONENTS, FractalpusExplainer } from "./FractalpusExplainer";
import {
  ACT_LIST,
  ACTS,
  TOTAL_FRAMES,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "./types/storyboard";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="FractalpusExplainer"
      component={FractalpusExplainer}
      durationInFrames={TOTAL_FRAMES}
      fps={VIDEO_FPS}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
    />
    {ACT_LIST.map((act) => (
      <Composition
        key={act.compositionId}
        id={act.compositionId}
        component={ACT_COMPONENTS[act.key]}
        durationInFrames={act.durationInFrames}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />
    ))}
  </>
);

export { ACTS };
