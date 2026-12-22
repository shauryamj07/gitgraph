'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { TourStep } from '@/lib/types';

interface VoiceTourProps {
  steps: TourStep[];
  onActiveNodeChange: (nodeId: string | null) => void;
}

const SPEEDS = [1, 1.25, 1.5] as const;

export function VoiceTour({ steps, onActiveNodeChange }: VoiceTourProps) {
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [muted, setMuted] = useState(false);
  const isPlayingRef = useRef(false);
  const advanceTimerRef = useRef<number | null>(null);

  const speed = SPEEDS[speedIndex];
  const currentStep =
    activeIndex >= 0 && activeIndex < steps.length ? steps[activeIndex] : null;

  const clearTimersAndSpeech = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakStep = useCallback(
    (idx: number, rate: number, isMuted: boolean, autoAdvance: boolean) => {
      if (idx < 0 || idx >= steps.length) {
        setIsPlaying(false);
        isPlayingRef.current = false;
        setActiveIndex(-1);
        onActiveNodeChange(null);
        return;
      }

      const step = steps[idx];
      setActiveIndex(idx);
      onActiveNodeChange(step.nodeId);
      clearTimersAndSpeech();

      const startedAt = Date.now();
      const minDwellMs = Math.round(3500 / rate);

      const scheduleNext = () => {
        if (!autoAdvance || !isPlayingRef.current) return;
        const elapsed = Date.now() - startedAt;
        const remaining = Math.max(0, minDwellMs - elapsed);
        if (idx + 1 < steps.length) {
          advanceTimerRef.current = window.setTimeout(() => {
            if (isPlayingRef.current) {
              speakStep(idx + 1, rate, isMuted, true);
            }
          }, remaining);
        } else {
          advanceTimerRef.current = window.setTimeout(() => {
            setIsPlaying(false);
            isPlayingRef.current = false;
          }, remaining);
        }
      };

      if (
        isMuted ||
        typeof window === 'undefined' ||
        !('speechSynthesis' in window)
      ) {
        scheduleNext();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(
        `${step.title}. ${step.narration}`
      );
      utterance.rate = rate;
      let finished = false;
      const done = () => {
        if (finished) return;
        finished = true;
        scheduleNext();
      };
      utterance.onend = done;
      utterance.onerror = done;
      window.speechSynthesis.speak(utterance);

      // Fallback safety timer in case speechSynthesis never fires onend in headless webviews
      if (autoAdvance) {
        advanceTimerRef.current = window.setTimeout(done, Math.max(minDwellMs + 2500, 6000));
      }
    },
    [steps, onActiveNodeChange, clearTimersAndSpeech]
  );

  useEffect(() => {
    clearTimersAndSpeech();
    setIsPlaying(false);
    isPlayingRef.current = false;
    setActiveIndex(-1);
    onActiveNodeChange(null);
    return () => {
      clearTimersAndSpeech();
    };
  }, [steps, onActiveNodeChange, clearTimersAndSpeech]);

  if (steps.length === 0) return null;

  const handlePlayPause = () => {
    if (isPlaying) {
      setIsPlaying(false);
      isPlayingRef.current = false;
      clearTimersAndSpeech();
    } else {
      const startIdx = activeIndex >= 0 && activeIndex < steps.length - 1 ? activeIndex : 0;
      setIsPlaying(true);
      isPlayingRef.current = true;
      speakStep(startIdx, speed, muted, true);
    }
  };

  const handleStep = (delta: number) => {
    setIsPlaying(false);
    isPlayingRef.current = false;
    const nextIdx =
      activeIndex < 0
        ? 0
        : Math.max(0, Math.min(steps.length - 1, activeIndex + delta));
    speakStep(nextIdx, speed, muted, false);
  };

  const handleStop = () => {
    setIsPlaying(false);
    isPlayingRef.current = false;
    clearTimersAndSpeech();
    setActiveIndex(-1);
    onActiveNodeChange(null);
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3.5 z-20 flex flex-col items-center gap-2 px-3">
      {currentStep ? (
        <div className="pointer-events-auto max-w-xl rounded-xl border border-border bg-card/95 px-4 py-2.5 text-center shadow-md">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-primary">
            Step {activeIndex + 1} / {steps.length} · {currentStep.title}
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-foreground">
            {currentStep.narration}
          </p>
        </div>
      ) : null}

      <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-border bg-card/95 p-1.5 shadow-md">
        <Button
          type="button"
          size="sm"
          onClick={handlePlayPause}
          className="h-7 rounded-full bg-primary px-3.5 text-xs font-semibold text-primary-foreground shadow-xs hover:opacity-90"
        >
          {isPlaying ? (
            <>
              <Pause className="mr-1.5 h-3.5 w-3.5" />
              Pause
            </>
          ) : (
            <>
              <Play className="mr-1.5 h-3.5 w-3.5" />
              Play Tour
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Previous tour step"
          onClick={() => handleStep(-1)}
          disabled={activeIndex <= 0}
          className="h-7 w-7 rounded-full p-0 text-foreground hover:bg-secondary"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <span className="min-w-[40px] text-center font-mono text-[11px] font-semibold text-foreground">
          {activeIndex >= 0
            ? `${activeIndex + 1}/${steps.length}`
            : `0/${steps.length}`}
        </span>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Next tour step"
          onClick={() => handleStep(1)}
          disabled={activeIndex >= steps.length - 1}
          className="h-7 w-7 rounded-full p-0 text-foreground hover:bg-secondary"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setSpeedIndex((i) => (i + 1) % SPEEDS.length)}
          aria-label="Cycle voice tour speed"
          className="h-7 rounded-full px-2 font-mono text-[11px] font-semibold text-foreground hover:bg-secondary"
        >
          {speed}x
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label={muted ? 'Unmute voice narration' : 'Mute voice narration'}
          onClick={() => {
            const nextMuted = !muted;
            setMuted(nextMuted);
            if (nextMuted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
              window.speechSynthesis.cancel();
            }
          }}
          className="h-7 w-7 rounded-full p-0 text-foreground hover:bg-secondary"
        >
          {muted ? (
            <VolumeX className="h-3.5 w-3.5 text-muted-foreground" />
          ) : (
            <Volume2 className="h-3.5 w-3.5" />
          )}
        </Button>

        {activeIndex >= 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label="Stop tour"
            onClick={handleStop}
            className="h-7 w-7 rounded-full p-0 text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <Square className="h-3 w-3" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
