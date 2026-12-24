import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { Act1_SingleChat } from "./scenes/Act1_SingleChat";
import { Act2_Topology } from "./scenes/Act2_Topology";
import { Act3_DisjointMemory } from "./scenes/Act3_DisjointMemory";
import { Act4_ShiftHandoff } from "./scenes/Act4_ShiftHandoff";
import { Act5_GearingRails } from "./scenes/Act5_GearingRails";
import { Act6_MetaPayoff } from "./scenes/Act6_MetaPayoff";
import { COLORS } from "./theme/tokens";
import { ACT_LIST, type ActKey } from "./types/storyboard";

export interface FractalpusExplainerProps {
  audioSrc?: string;
}

export const ACT_COMPONENTS: Record<ActKey, React.FC> = {
  act1: Act1_SingleChat,
  act2: Act2_Topology,
  act3: Act3_DisjointMemory,
  act4: Act4_ShiftHandoff,
  act5: Act5_GearingRails,
  act6: Act6_MetaPayoff,
};

export const FractalpusExplainer: React.FC<FractalpusExplainerProps> = ({
  audioSrc,
}) => (
  <AbsoluteFill style={{ backgroundColor: COLORS.bg }}>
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
    <Audio src={audioSrc ?? staticFile("audio/soundtrack.mp3")} />
  </AbsoluteFill>
);
