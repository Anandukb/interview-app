import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw } from 'lucide-react';
import type { Steps } from '../lib/useSteps';

export const StepControls = ({ steps: { at, playing, ended, canPlay, goTo, toggle } }: { steps: Steps }) => (
  <div className="flex shrink-0 gap-1">
    <Control label="Previous step" disabled={at === 0} onClick={() => goTo(at - 1)}><ArrowLeft size={18} /></Control>
    {canPlay && (
      <Control label={ended ? 'Replay' : playing ? 'Pause' : 'Play'} onClick={toggle}>
        {ended ? <RotateCcw size={18} /> : playing ? <Pause size={18} /> : <Play size={18} />}
      </Control>
    )}
    <Control label="Next step" disabled={ended} onClick={() => goTo(at + 1)}><ArrowRight size={18} /></Control>
  </div>
);

const Control = ({ label, ...rest }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    aria-label={label}
    className="grid h-10 w-10 place-items-center rounded-xl text-fg-muted transition-[color,background-color,scale] hover:bg-surface-3 hover:text-fg active:scale-90 disabled:pointer-events-none disabled:opacity-35"
    {...rest}
  />
);
