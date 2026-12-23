export type GamePhase =
  | 'title'
  | 'explore'
  | 'dialogue'
  | 'kneeling_intro'
  | 'proposal'
  | 'celebration';

export type CharacterPose =
  | 'idle'
  | 'walk'
  | 'sit'
  | 'greet'
  | 'talk'
  | 'shy'
  | 'surprised'
  | 'comfort'
  | 'listen'
  | 'kneel'
  | 'celebrate';

export type CameraPreset = 'fpp' | 'tpp' | 'follow' | 'high' | 'cinematic' | 'palace' | 'pond' | 'closeup' | 'proposal';

export type LightingPreset = 'moonlight' | 'twilight' | 'golden';

export type SpeakerId = 'ali' | 'tuba' | 'narrator';

export interface StoryChoice {
  id: string;
  text: string;
  nextNodeId: string;
  affectionDelta: number;
  aliPose: CharacterPose;
  tubaPose: CharacterPose;
  cameraPreset?: CameraPreset;
  lightingHint?: LightingPreset;
  soundCue?: 'chime' | 'warm' | 'proposal' | 'celebrate';
  petalBurst?: number;
}

export interface StoryNode {
  id: string;
  chapter: number;
  chapterTitle: string;
  speaker: SpeakerId;
  speakerName: string;
  text: string;
  aliPose: CharacterPose;
  tubaPose: CharacterPose;
  cameraPreset: CameraPreset;
  lightingHint?: LightingPreset;
  choices?: StoryChoice[];
  triggerKneel?: boolean;
  triggerCelebration?: boolean;
  petalBurst?: number;
  soundCue?: 'chime' | 'warm' | 'proposal' | 'celebrate';
  isEnding?: boolean;
  endingTitle?: string;
  endingSubtitle?: string;
}

export interface SavedProgress {
  bestAffection: number;
  endingsReached: string[];
  surpriseUnlocked: boolean;
  lastCompletedAt?: number;
}
