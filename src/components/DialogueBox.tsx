import { useEffect, useState } from 'react';
import { ChevronRight, Heart } from 'lucide-react';
import { StoryChoice, StoryNode } from '../types/game';

interface DialogueBoxProps {
  node: StoryNode;
  showHearts: boolean;
  onSelectChoice: (choice: StoryChoice) => void;
  onReplay: () => void;
  onContinueExplore: () => void;
  lastAffectionDelta: number | null;
}

export function DialogueBox({
  node,
  showHearts,
  onSelectChoice,
  onReplay,
  onContinueExplore,
  lastAffectionDelta,
}: DialogueBoxProps) {
  const [displayedText, setDisplayedText] = useState('');
  const [typingDone, setTypingDone] = useState(false);

  useEffect(() => {
    setDisplayedText('');
    setTypingDone(false);
    let idx = 0;
    const full = node.text;
    const timer = window.setInterval(() => {
      idx += 2;
      if (idx >= full.length) {
        setDisplayedText(full);
        setTypingDone(true);
        window.clearInterval(timer);
      } else {
        setDisplayedText(full.slice(0, idx));
      }
    }, 26);

    return () => window.clearInterval(timer);
  }, [node.id, node.text]);

  const finishTyping = () => {
    if (!typingDone) {
      setDisplayedText(node.text);
      setTypingDone(true);
    }
  };

  return (
    <div className="w-full max-w-[760px] mx-auto px-3 sm:px-4 pointer-events-auto">
      <div
        onClick={finishTyping}
        className="rounded-2xl border border-[#b7d1f5]/30 bg-[#0d1626]/[0.90] shadow-[0_18px_50px_rgba(0,0,0,0.58)] px-4 py-3.5 sm:px-6 sm:py-5 cursor-pointer"
      >
        <div className="flex items-center justify-between gap-3 mb-1.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display-bn text-base sm:text-lg font-bold text-[#e6c27a] whitespace-nowrap">
              {node.speakerName}
            </span>
            <span className="text-[#a8c3e6]/40" aria-hidden="true">
              ·
            </span>
            <span className="text-xs sm:text-sm text-[#c7dcf7]/75 truncate">
              {node.chapterTitle}
            </span>
          </div>

          {showHearts && lastAffectionDelta !== null && lastAffectionDelta > 0 && (
            <div className="flex items-center gap-1 text-xs font-medium text-[#ff9bb0] tabular-nums whitespace-nowrap shrink-0">
              <Heart className="w-3.5 h-3.5 fill-[#ff7a98] text-[#ff7a98]" />
              <span>+{lastAffectionDelta}</span>
            </div>
          )}
        </div>

        <p className="font-display-bn text-[17px] sm:text-[20px] leading-relaxed text-[#f2f6ff] min-h-[3.1rem]">
          {displayedText}
        </p>

        {node.choices && node.choices.length > 0 && typingDone && (
          <div className="mt-3.5 pt-3 border-t border-[#b7d1f5]/20 flex flex-col sm:flex-row sm:flex-wrap gap-2">
            {node.choices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectChoice(choice);
                }}
                className="group flex items-center justify-between gap-2 px-4 py-2.5 min-h-[46px] rounded-xl border border-[#b7d1f5]/32 bg-[#16243d]/92 active:bg-[#233a5e] hover:bg-[#1e3152] hover:border-[#e6c27a]/75 text-[#f2f6ff] text-sm sm:text-[15px] font-medium transition-colors cursor-pointer text-left"
              >
                <span>{choice.text}</span>
                <ChevronRight className="w-4 h-4 text-[#e6c27a]/85 group-hover:translate-x-0.5 group-hover:text-white transition-transform shrink-0" />
              </button>
            ))}
          </div>
        )}

        {node.isEnding && typingDone && (
          <div className="mt-4 pt-3 border-t border-[#b7d1f5]/25 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="font-display-bn text-base font-bold text-[#e6c27a]">
                {node.endingTitle}
              </div>
              <div className="text-xs sm:text-sm text-[#d4e3f7]/85">
                {node.endingSubtitle}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onContinueExplore();
                }}
                className="px-4 py-2.5 min-h-[44px] rounded-xl border border-[#b7d1f5]/35 bg-[#16243d] hover:bg-[#1f3252] text-[#eaf2ff] text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                আবার ঘুরুন
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onReplay();
                }}
                className="px-4 py-2.5 min-h-[44px] rounded-xl bg-[#b8294b] hover:bg-[#cf3258] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                শুরু থেকে
              </button>
            </div>
          </div>
        )}

        {!typingDone && (
          <div className="mt-1.5 text-right text-[11px] text-[#c7dcf7]/50">
            সম্পূর্ণ লেখা দেখতে ট্যাপ করুন
          </div>
        )}
      </div>
    </div>
  );
}
