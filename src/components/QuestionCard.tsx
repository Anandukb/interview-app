import { Check } from 'lucide-react';
import { renderInlineFormatting } from '../lib/markdown';
import { cn } from '../lib/cn';
import type { Difficulty } from '../admin/types';

const DIFF_TEXT: Record<string, string> = { easy: 'text-success', medium: 'text-warning', hard: 'text-danger' };

export const DifficultyLabel = ({ value, className }: { value: Difficulty; className?: string }) =>
  value ? <span className={cn('text-xs font-medium capitalize', DIFF_TEXT[value], className)}>{value}</span> : null;

/** Position in the list, or a tick once the question is finished. */
export const QuestionNumber = ({ n, done }: { n: number; done: boolean }) => (
  <span
    className={cn(
      'grid h-6 w-7 shrink-0 place-items-center font-mono text-xs tabular-nums',
      done ? 'text-success' : 'text-fg-subtle'
    )}
  >
    {done ? <Check size={15} strokeWidth={2.5} aria-label="Done" /> : n}
  </span>
);

interface QuestionCardProps {
  number: number;
  title: string;
  difficulty: Difficulty;
  done: boolean;
  selected?: boolean;
  onClick: () => void;
}

/** One row in a question list. Used full-width and in the practice sidebar. */
const QuestionCard = ({ number, title, difficulty, done, selected = false, onClick }: QuestionCardProps) => (
  <button
    type="button"
    onClick={onClick}
    aria-current={selected ? 'true' : undefined}
    className={cn(
      'flex w-full items-start gap-3 px-3 py-3 text-left transition-colors sm:px-4',
      selected ? 'bg-brand-soft' : 'hover:bg-surface-2'
    )}
  >
    <QuestionNumber n={number} done={done} />
    <span className={cn('min-w-0 flex-1 text-sm leading-6', selected ? 'font-semibold' : 'font-medium')}>
      {renderInlineFormatting(title)}
    </span>
    <DifficultyLabel value={difficulty} className="shrink-0 leading-6" />
  </button>
);

export default QuestionCard;
