import { RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { GamePhase } from '../types/game';

interface HudOverlayProps {
  phase: GamePhase;
  locationLabel: string;
  muted: boolean;
  onToggleMute: () => void;
  onReplay: () => void;
}

export function HudOverlay({
  phase,
  locationLabel,
  muted,
  onToggleMute,
  onReplay,
}: HudOverlayProps) {
  return (
    <>
      {/* Minimal Top-Left Unboxed Title & Location */}
      <div className="fixed top-0 left-0 safe-top pl-4 sm:pl-6 z-20 pointer-events-none select-none">
        <div className="flex flex-col drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
          <h1 className="font-display-bn text-base sm:text-xl font-bold text-[#edf3ff] tracking-wide whitespace-nowrap">
            জোছনা রাতের প্রাসাদ
          </h1>
          {phase === 'explore' && (
            <span className="text-xs text-[#b7cfee]/85 whitespace-nowrap">
              {locationLabel}
            </span>
          )}
        </div>
      </div>

      {/* Top-Right Minimal Circular Audio & Restart Controls */}
      <div className="fixed top-0 right-0 safe-top pr-4 sm:pr-6 z-20 flex items-center gap-2 pointer-events-auto">
        {phase !== 'title' && (
          <button
            type="button"
            onClick={onReplay}
            aria-label="পুনরায় শুরু করুন"
            className="w-10 h-10 rounded-full bg-[#070f1d]/[0.78] active:bg-[#13223b] border border-[#a9c6eb]/24 flex items-center justify-center text-[#dce9fa] transition-colors cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'শব্দ চালু করুন' : 'শব্দ বন্ধ করুন'}
          className="w-10 h-10 rounded-full bg-[#070f1d]/[0.78] active:bg-[#13223b] border border-[#a9c6eb]/24 flex items-center justify-center text-[#dce9fa] transition-colors cursor-pointer shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>
      </div>
    </>
  );
}
