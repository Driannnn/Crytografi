'use client';

import { useEffect, useRef, useState } from 'react';
import { Play, Pause, SkipBack, SkipForward, RotateCcw, Rewind } from 'lucide-react';

interface StepPlayerProps {
  step: number;
  total: number;
  onChange: (step: number) => void;
  speedMs?: number;
  label?: string;
  description?: string;
}

/**
 * Shared playback controls for step-by-step visualizers.
 * Auto-pauses when reaching the last step.
 */
export default function StepPlayer({
  step,
  total,
  onChange,
  speedMs = 900,
  label,
  description,
}: StepPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!playing) return;
    timer.current = setInterval(() => {
      onChange(Math.min(step + 1, total - 1));
    }, speedMs);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing, step, total, speedMs, onChange]);

  // Auto-pause when reaching the end
  useEffect(() => {
    if (step >= total - 1 && playing) setPlaying(false);
  }, [step, total, playing]);

  const goto = (s: number) => onChange(Math.max(0, Math.min(total - 1, s)));

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          {label && (
            <div className="font-[family-name:var(--font-orbitron)] text-sm uppercase tracking-widest text-[#9dfaff] font-semibold">
              {label}
            </div>
          )}
          {description && (
            <div className="text-sm text-gray-300 leading-relaxed max-w-2xl">{description}</div>
          )}
        </div>
        <div className="font-[family-name:var(--font-orbitron)] text-sm text-gray-200 font-semibold whitespace-nowrap">
          Step <span className="text-[#9dfaff] text-base">{Math.min(step + 1, total)}</span>
          <span className="text-gray-500"> / {total}</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 w-full bg-[rgba(0,240,255,0.08)] rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#00f0ff] via-[#b000ff] to-[#00ff41] transition-[width] duration-300"
          style={{
            width: `${total <= 1 ? 100 : (step / (total - 1)) * 100}%`,
            boxShadow: '0 0 10px rgba(0,240,255,0.5)',
          }}
        />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => goto(0)}
          className="btn-neon-blue px-3 py-2 rounded-lg text-xs flex items-center gap-1"
          aria-label="Reset to first step"
        >
          <Rewind className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => goto(step - 1)}
          disabled={step === 0}
          className="btn-neon-blue px-3 py-2 rounded-lg text-xs flex items-center gap-1 disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Previous step"
        >
          <SkipBack className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => {
            if (step >= total - 1) goto(0);
            setPlaying((p) => !p);
          }}
          className="btn-neon-green px-4 py-2 rounded-lg text-xs flex items-center gap-2 font-[family-name:var(--font-orbitron)] uppercase tracking-wider"
        >
          {playing ? (
            <>
              <Pause className="w-3.5 h-3.5" /> Pause
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5" /> Play
            </>
          )}
        </button>
        <button
          onClick={() => goto(step + 1)}
          disabled={step >= total - 1}
          className="btn-neon-blue px-3 py-2 rounded-lg text-xs flex items-center gap-1 disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Next step"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => {
            setPlaying(false);
            goto(0);
          }}
          className="btn-neon-purple px-3 py-2 rounded-lg text-xs flex items-center gap-1"
          aria-label="Reset"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
