import React from "react";
import { Composition, Sequence } from "remotion";
import {
  Act1_SingleChat,
  Act2_Topology,
  Act3_DisjointMemory,
  Act4_ShiftHandoff,
  Act5_GearingRails,
  Act6_MetaPayoff,
} from "./scenes/stubs";
import {
  ACT_LIST,
  ACTS,
  TOTAL_FRAMES,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  type ActKey,
} from "./types/storyboard";

const ACT_COMPONENTS: Record<ActKey, React.FC> = {
  act1: Act1_SingleChat,
  act2: Act2_Topology,
  act3: Act3_DisjointMemory,
  act4: Act4_ShiftHandoff,
  act5: Act5_GearingRails,
  act6: Act6_MetaPayoff,
};

const FractalpusExplainer: React.FC = () => (
  <>
    {ACT_LIST.map((act) => {
      const ActComponent = ACT_COMPONENTS[act.key];
      return (
        <Sequence
          key={act.key}
          from={act.startFrame}
          durationInFrames={act.durationInFrames}
          name={act.id}
        >
          <ActComponent />
        </Sequence>
      );
    })}
  </>
);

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
