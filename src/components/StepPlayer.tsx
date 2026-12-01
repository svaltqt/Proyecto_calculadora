import { useEffect, useId, useState } from 'react';
import {
  clampStep,
  PLAYER_SPEEDS,
  type PlayerSpeed,
  playStart,
  stepDelayMs,
} from '@/visualization/player';

interface StepPlayerProps {
  /** Current step k, shared with the plot, the table and the explanation. */
  step: number;
  lastStep: number;
  onStepChange: (step: number) => void;
}

const control =
  'flex h-9 min-w-9 items-center justify-center rounded-md border border-grid bg-surface px-2 hover:border-accent disabled:opacity-40 disabled:hover:border-grid';

/** Plays the iterations like a video: ⏮ ◀ ▶ ⏭, play/pause, speed and a k slider. */
export function StepPlayer({ step, lastStep, onStepChange }: StepPlayerProps) {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<PlayerSpeed>(1);
  const sliderId = useId();
  const speedId = useId();
  const current = clampStep(step, lastStep);

  useEffect(() => {
    if (!playing) return;
    if (current >= lastStep) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(
      () => onStepChange(current + 1),
      stepDelayMs(speed),
    );
    return () => window.clearTimeout(timer);
  }, [playing, current, lastStep, speed, onStepChange]);

  /** A manual move stops playback. */
  const goTo = (next: number) => {
    setPlaying(false);
    onStepChange(clampStep(next, lastStep));
  };

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    onStepChange(playStart(current, lastStep));
    setPlaying(true);
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="Primer paso"
          title="Primer paso"
          onClick={() => goTo(0)}
          disabled={current === 0}
          className={control}
        >
          <span aria-hidden="true">⏮</span>
        </button>
        <button
          type="button"
          aria-label="Paso anterior"
          title="Paso anterior"
          onClick={() => goTo(current - 1)}
          disabled={current === 0}
          className={control}
        >
          <span aria-hidden="true">◀</span>
        </button>
        <button
          type="button"
          onClick={togglePlay}
          disabled={lastStep === 0}
          className={`${control} min-w-28 gap-1.5 font-medium text-sm`}
        >
          <span aria-hidden="true">{playing ? '⏸' : '⏵'}</span>
          {playing ? 'Pausar' : 'Reproducir'}
        </button>
        <button
          type="button"
          aria-label="Paso siguiente"
          title="Paso siguiente"
          onClick={() => goTo(current + 1)}
          disabled={current === lastStep}
          className={control}
        >
          <span aria-hidden="true">▶</span>
        </button>
        <button
          type="button"
          aria-label="Último paso"
          title="Último paso"
          onClick={() => goTo(lastStep)}
          disabled={current === lastStep}
          className={control}
        >
          <span aria-hidden="true">⏭</span>
        </button>
      </div>

      <div className="flex min-w-48 flex-1 basis-full items-center gap-3 sm:basis-auto">
        <label htmlFor={sliderId} className="font-medium text-sm">
          Paso
        </label>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={lastStep}
          step={1}
          value={current}
          onChange={(event) => goTo(Number(event.target.value))}
          aria-valuetext={`k = ${current} de ${lastStep}`}
          className="flex-1 accent-accent"
        />
        <output
          htmlFor={sliderId}
          className="min-w-20 whitespace-nowrap font-mono text-sm tabular-nums"
        >
          k = {current}/{lastStep}
        </output>
      </div>

      <div className="flex items-center gap-2">
        <label htmlFor={speedId} className="text-muted text-sm">
          Velocidad
        </label>
        <select
          id={speedId}
          value={speed}
          onChange={(event) =>
            setSpeed(Number(event.target.value) as PlayerSpeed)
          }
          className="rounded-md border border-grid bg-surface px-2 py-1.5 text-sm"
        >
          {PLAYER_SPEEDS.map((option) => (
            <option key={option} value={option}>
              {option}×
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
