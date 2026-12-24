import { useId } from 'react';
import { motion } from 'framer-motion';
import { spring } from '../../lib/motion';
import { cn } from '../../lib/cn';
import type { Difficulty } from '../../admin/types';

export type DifficultyChoice = 'all' | Exclude<Difficulty, ''>;

const CHOICES: { value: DifficultyChoice; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
];

interface Props {
  value: DifficultyChoice;
  onChange: (value: DifficultyChoice) => void;
  /** Difficulty of every question in the list; empty strings are unrated. */
  difficulties: Difficulty[];
}

/** Hidden until at least one question has a rating, since it would do nothing. */
export const DifficultyFilter = ({ value, onChange, difficulties }: Props) => {
  const id = useId();
  if (!difficulties.some(Boolean)) return null;

  return (
    <div role="group" aria-label="Difficulty" className="inline-flex h-11 rounded-xl border border-border bg-surface p-1 3xl:h-13">
      {CHOICES.map((c) => {
        const count = c.value === 'all' ? difficulties.length : difficulties.filter((d) => d === c.value).length;
        const active = value === c.value;
        return (
          <button
            key={c.value}
            type="button"
            aria-pressed={active}
            disabled={count === 0}
            onClick={() => onChange(c.value)}
            className={cn(
              'relative isolate rounded-lg px-2.5 text-[13px] font-medium 3xl:px-4 3xl:text-base transition-colors disabled:cursor-not-allowed disabled:opacity-40',
              active ? 'text-fg' : 'text-fg-muted hover:text-fg'
            )}
          >
            {active && <motion.span layoutId={id} transition={spring} className="absolute inset-0 -z-10 rounded-lg bg-surface-3" />}
            {c.label} <span className="ml-0.5 font-normal tabular-nums text-fg-subtle">{count}</span>
          </button>
        );
      })}
    </div>
  );
};
