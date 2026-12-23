/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, MessageCircle, Play } from 'lucide-react';
import { SceneEngine } from './three/SceneEngine';
import { RomanticAudioEngine } from './three/audio';
import { PROPOSAL_NODE_ID, STORY_NODES, STORY_START_NODE } from './data/story';
import {
  GamePhase,
  SavedProgress,
  StoryChoice,
} from './types/game';
import { DialogueBox } from './components/DialogueBox';
import { HudOverlay } from './components/HudOverlay';
import { TouchJoystick } from './components/TouchJoystick';

const STORAGE_KEY = 'rajprashader_bikel_v2';

function loadSavedProgress(): SavedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestAffection: 0, endingsReached: [], surpriseUnlocked: false };
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      bestAffection: typeof parsed.bestAffection === 'number' ? parsed.bestAffection : 0,
      endingsReached: Array.isArray(parsed.endingsReached) ? parsed.endingsReached : [],
      surpriseUnlocked: Boolean(parsed.surpriseUnlocked),
    };
  } catch {
    return { bestAffection: 0, endingsReached: [], surpriseUnlocked: false };
  }
}

function saveProgress(progress: SavedProgress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SceneEngine | null>(null);
  const audioRef = useRef<RomanticAudioEngine | null>(null);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [currentNodeId, setCurrentNodeId] = useState<string>(STORY_START_NODE);
  const [affection, setAffection] = useState<number>(20);
  const [lastAffectionDelta, setLastAffectionDelta] = useState<number | null>(null);
  const [exploreView, setExploreView] = useState<'fpp' | 'tpp' | 'high'>('fpp');
  const [muted, setMuted] = useState<boolean>(false);
  const [nearAli, setNearAli] = useState<boolean>(false);
  const [locationLabel, setLocationLabel] = useState<string>('অন্দরমহল');
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [surpriseRevealed, setSurpriseRevealed] = useState<boolean>(false);
  const [saved, setSaved] = useState<SavedProgress>(() => loadSavedProgress());

  const enterNodeRef = useRef<
    (nodeId: string, overridePhase?: GamePhase, latestAffection?: number) => void
  >(() => {});
  const startConversationRef = useRef<() => void>(() => {});

  const enterNode = useCallback(
    (nodeId: string, overridePhase?: GamePhase, latestAffection?: number) => {
      const node = STORY_NODES[nodeId];
      if (!node || !engineRef.current) return;

      setCurrentNodeId(nodeId);
      const nextPhase: GamePhase =
        overridePhase ??
        (node.triggerCelebration
          ? 'celebration'
          : node.triggerKneel
            ? 'proposal'
            : 'dialogue');

      if (node.triggerKneel || node.triggerCelebration) {
        setSurpriseRevealed(true);
      }

      setPhase(nextPhase);
      engineRef.current.setPhase(nextPhase);
      engineRef.current.setPoses(node.aliPose, node.tubaPose);
      engineRef.current.setCameraPreset(node.cameraPreset);

      if (node.lightingHint) {
        engineRef.current.setLightingPreset(node.lightingHint);
      }
      if (node.petalBurst) {
        engineRef.current.spawnPetals(node.petalBurst);
      }
      if (node.soundCue) {
        audioRef.current?.playCue(node.soundCue);
      }

      if (node.isEnding) {
        const finalScore = latestAffection ?? affection;
        setSaved((prev) => {
          const next: SavedProgress = {
            bestAffection: Math.max(prev.bestAffection, finalScore),
            endingsReached: prev.endingsReached.includes(node.id)
              ? prev.endingsReached
              : [...prev.endingsReached, node.id],
            surpriseUnlocked: true,
            lastCompletedAt: Date.now(),
          };
          saveProgress(next);
          return next;
        });
      }
    },
    [affection]
  );

  const handleStartConversation = useCallback(() => {
    audioRef.current?.unlock();
    engineRef.current?.setMoveInput(0, 0);
    setLastAffectionDelta(null);
    enterNode(STORY_START_NODE, 'dialogue');
  }, [enterNode]);

  useEffect(() => {
    enterNodeRef.current = enterNode;
  }, [enterNode]);

  useEffect(() => {
    startConversationRef.current = handleStartConversation;
  }, [handleStartConversation]);

  // Mount Three.js engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const audio = new RomanticAudioEngine();
    audioRef.current = audio;

    const engine = new SceneEngine(mount, audio, {
      onProximityChange: (isNear, loc) => {
        setNearAli(isNear);
        setLocationLabel(loc);
      },
      onKneelSequenceReady: () => {
        enterNodeRef.current(PROPOSAL_NODE_ID, 'proposal');
      },
      onTapAli: () => {
        startConversationRef.current();
      },
      onContextLostChange: (lost) => {
        setContextLost(lost);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      audio.dispose();
      engineRef.current = null;
      audioRef.current = null;
    };
  }, []);

  const handleStartExplore = () => {
    audioRef.current?.unlock();
    audioRef.current?.playCue('chime');
    setAffection(20);
    setLastAffectionDelta(null);
    setSurpriseRevealed(false);
    setCurrentNodeId(STORY_START_NODE);
    setExploreView('fpp');
    setLocationLabel('রানীমহল');
    setNearAli(false);
    setPhase('explore');
    engineRef.current?.resetForExploration();
  };

  const handleContinueExplore = () => {
    audioRef.current?.unlock();
    setPhase('explore');
    setExploreView('fpp');
    engineRef.current?.setPhase('explore');
  };

  const handleJoystickMove = useCallback((x: number, y: number) => {
    engineRef.current?.setMoveInput(x, y);
  }, []);

  const handleSelectChoice = (choice: StoryChoice) => {
    audioRef.current?.unlock();
    const nextAffection = Math.min(100, affection + choice.affectionDelta);
    setAffection(nextAffection);
    setLastAffectionDelta(choice.affectionDelta);

    if (choice.petalBurst && surpriseRevealed) {
      engineRef.current?.spawnPetals(choice.petalBurst);
    }
    if (choice.soundCue) {
      audioRef.current?.playCue(choice.soundCue);
    }

    const nextNode = STORY_NODES[choice.nextNodeId];
    if (nextNode?.triggerKneel && phase !== 'proposal') {
      setSurpriseRevealed(true);
      setCurrentNodeId(PROPOSAL_NODE_ID);
      setPhase('kneeling_intro');
      engineRef.current?.setPhase('kneeling_intro');
      return;
    }

    enterNode(choice.nextNodeId, undefined, nextAffection);
  };

  const handleCycleExploreView = () => {
    const next = engineRef.current?.cycleExploreView();
    if (next) {
      setExploreView(next);
    }
  };

  const handleToggleMute = () => {
    audioRef.current?.unlock();
    setMuted((prev) => {
      const next = !prev;
      audioRef.current?.setMuted(next);
      return next;
    });
  };

  const currentNode = STORY_NODES[currentNodeId] ?? STORY_NODES[STORY_START_NODE];

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b1322]">
      {/* Isolated full-bleed WebGL viewport */}
      <div ref={canvasMountRef} className="fixed inset-0 w-full h-full touch-none select-none" />

      {/* Minimal HUD (Light switcher removed per request) */}
      <HudOverlay
        phase={phase}
        locationLabel={locationLabel}
        muted={muted}
        onToggleMute={handleToggleMute}
        onReplay={handleStartExplore}
      />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1322]/95 p-6 text-center">
          <div className="max-w-sm rounded-2xl border border-[#b7d1f5]/30 bg-[#121e33] p-6">
            <h2 className="font-display-bn text-xl font-bold text-[#e6c27a] mb-2">
              দৃশ্য পুনরায় লোড হচ্ছে
            </h2>
            <p className="text-sm text-[#dceaff]/85 mb-4">
              একটু অপেক্ষা করুন অথবা পেজটি রিলোড করুন।
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 min-h-[44px] rounded-xl bg-[#b8294b] text-white text-sm font-semibold cursor-pointer"
            >
              রিলোড করুন
            </button>
          </div>
        </div>
      )}

      {/* Spoiler-Free Peaceful Moonlit Title Overlay */}
      {phase === 'title' && (
        <div className="fixed inset-x-0 bottom-0 safe-bottom pb-8 sm:pb-14 z-20 flex justify-center px-4 pointer-events-none">
          <div className="pointer-events-auto flex flex-col items-center text-center max-w-md w-full rounded-2xl bg-[#0b1322]/[0.80] border border-[#b7d1f5]/28 px-6 py-5 sm:px-8 sm:py-6 shadow-[0_20px_56px_rgba(0,0,0,0.55)]">
            <p className="text-xs sm:text-sm text-[#c7dcf7] mb-1">
              নিঝুম গ্রাম · চাঁদের আলো
            </p>
            <h2 className="font-display-bn text-2xl sm:text-4xl font-bold text-[#f2f6ff] leading-tight mb-2">
              জোছনা রাতের প্রাসাদ
            </h2>
            <p className="text-sm text-[#d4e3f7]/85 mb-5 leading-relaxed">
              চাঁদের হালকা আলোয় প্রাসাদের ভেতর আর বাইরের পুকুরপাড় ঘুরে দেখুন।
            </p>
            <button
              type="button"
              onClick={handleStartExplore}
              className="flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-3.5 min-h-[48px] rounded-xl bg-[#e6c27a] hover:bg-[#f0d192] active:bg-[#d4ae62] text-[#111927] text-base font-bold transition-colors cursor-pointer shadow-md"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>প্রবেশ করুন</span>
            </button>
          </div>
        </div>
      )}

      {/* Free Exploration Mobile Controls (FPP default + Requested Hint!) */}
      {phase === 'explore' && (
        <>
          {/* Compact Requested Hint Label at Top-Center */}
          <div className="fixed top-14 sm:top-5 left-1/2 -translate-x-1/2 z-10 pointer-events-none px-3">
            <div className="rounded-full bg-[#0b1322]/[0.76] border border-[#b7d1f5]/28 px-4 py-1.5 text-xs font-medium text-[#eaf2ff] whitespace-nowrap shadow-[0_6px_18px_rgba(0,0,0,0.42)]">
              {nearAli ? 'আলী এখানে! কথা বলুন' : 'আলীকে খুঁজে বের করুন'}
            </div>
          </div>

          {/* Left-hand Sleek Mobile Thumb Joystick */}
          <div className="fixed bottom-0 left-0 safe-bottom pl-4 sm:pl-6 pb-4 z-20 pointer-events-auto">
            <TouchJoystick onMove={handleJoystickMove} />
          </div>

          {/* Sleek FPP / TPP / High Camera View Toggle Button anchored cleanly bottom-right */}
          <div className="fixed bottom-0 right-0 safe-bottom pr-4 sm:pr-6 pb-4 z-20 pointer-events-auto">
            <button
              type="button"
              onClick={handleCycleExploreView}
              aria-label="ক্যামেরা দৃশ্য বদলান"
              className="flex items-center gap-1.5 px-3.5 min-h-[42px] rounded-full bg-[#070f1d]/[0.82] active:bg-[#13223b] border border-[#a9c6eb]/28 text-xs font-semibold text-[#eaf2ff] transition-colors cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.45)] whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 text-[#e6c27a]" />
              <span>{exploreView === 'fpp' ? 'FPP' : exploreView === 'tpp' ? 'TPP' : 'উপর'}</span>
            </button>
          </div>

          {/* Contextual Talk Button ONLY when Tuba walks near Ali Hosen */}
          {nearAli && (
            <div className="fixed bottom-16 right-4 sm:right-6 z-20 pointer-events-auto">
              <button
                type="button"
                onClick={handleStartConversation}
                className="flex items-center gap-2 px-5 py-3 min-h-[48px] rounded-full bg-[#e6c27a] hover:bg-[#f0d192] active:bg-[#d4ae62] text-[#111927] text-sm sm:text-base font-bold shadow-[0_8px_28px_rgba(0,0,0,0.48)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>কথা বলুন</span>
              </button>
            </div>
          )}
        </>
      )}

      {/* Surprise Kneeling Reveal Transition */}
      {phase === 'kneeling_intro' && (
        <div className="fixed inset-x-0 bottom-0 safe-bottom pb-14 z-20 flex justify-center px-4 pointer-events-none">
          <div className="rounded-2xl bg-[#0d1626]/[0.88] border border-[#b7d1f5]/35 px-6 py-3.5 shadow-xl text-center">
            <p className="font-display-bn text-base sm:text-lg text-[#f7e7c5]">
              হঠাৎ... জোছনার আলোয় তিনি হাঁটু গেড়ে বসলেন!
            </p>
          </div>
        </div>
      )}

      {/* Dialogue & Proposal Choice Overlay */}
      {(phase === 'dialogue' || phase === 'proposal' || phase === 'celebration') && (
        <div className="fixed inset-x-0 bottom-0 safe-bottom pb-14 sm:pb-16 z-20 pointer-events-none">
          <DialogueBox
            node={currentNode}
            showHearts={surpriseRevealed}
            onSelectChoice={handleSelectChoice}
            onReplay={handleStartExplore}
            onContinueExplore={handleContinueExplore}
            lastAffectionDelta={lastAffectionDelta}
          />
        </div>
      )}
    </div>
  );
}
