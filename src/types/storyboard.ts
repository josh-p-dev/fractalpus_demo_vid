export const VIDEO_FPS = 60;
export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;
export const TOTAL_FRAMES = 9300;

export type OrgTier = "L0" | "L1" | "L2" | "L3" | "WORKER";
export type ActKey = "act1" | "act2" | "act3" | "act4" | "act5" | "act6";

export interface ActSpec {
  key: ActKey;
  id: string;
  compositionId: string;
  startFrame: number;
  durationInFrames: number;
  label: string;
}

export const ACTS: Record<ActKey, ActSpec> = {
  act1: {
    key: "act1",
    id: "Act1_SingleChat",
    compositionId: "Act1-SingleChat",
    startFrame: 0,
    durationInFrames: 1500,
    label: "1 CHAT · SERIAL · CONTEXT ROT",
  },
  act2: {
    key: "act2",
    id: "Act2_Topology",
    compositionId: "Act2-Topology",
    startFrame: 1500,
    durationInFrames: 1800,
    label: "4-TIER PARALLEL FAN-OUT",
  },
  act3: {
    key: "act3",
    id: "Act3_DisjointMemory",
    compositionId: "Act3-DisjointMemory",
    startFrame: 3300,
    durationInFrames: 1800,
    label: "1 WRITER / FILE · 0 COLLISIONS",
  },
  act4: {
    key: "act4",
    id: "Act4_ShiftHandoff",
    compositionId: "Act4-ShiftHandoff",
    startFrame: 5100,
    durationInFrames: 1500,
    label: "LOSSLESS SHIFT HANDOFF",
  },
  act5: {
    key: "act5",
    id: "Act5_GearingRails",
    compositionId: "Act5-GearingRails",
    startFrame: 6600,
    durationInFrames: 1500,
    label: "SMART GEARING · SAFETY RAILS",
  },
  act6: {
    key: "act6",
    id: "Act6_MetaPayoff",
    compositionId: "Act6-MetaPayoff",
    startFrame: 8100,
    durationInFrames: 1200,
    label: "BUILT BY FRACTALPUS",
  },
};

export const ACT_LIST: ActSpec[] = [
  ACTS.act1,
  ACTS.act2,
  ACTS.act3,
  ACTS.act4,
  ACTS.act5,
  ACTS.act6,
];

export function framesToSeconds(frames: number): number {
  return frames / VIDEO_FPS;
}

export function secondsToFrames(seconds: number): number {
  return Math.round(seconds * VIDEO_FPS);
}
