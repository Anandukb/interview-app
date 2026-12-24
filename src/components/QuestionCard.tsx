import { motion } from 'framer-motion';
import { renderInlineFormatting } from '../lib/markdown';
import { spring } from '../lib/motion';
import { cn } from '../lib/cn';
import type { Difficulty } from '../admin/types';

const DIFF_TEXT: Record<string, string> = { easy: 'text-success', medium: 'text-warning', hard: 'text-danger' };

export const DifficultyLabel = ({ value, className }: { value: Difficulty; className?: string }) =>
  value ? <span className={cn('text-xs font-medium capitalize', DIFF_TEXT[value], className)}>{value}</span> : null;

/** A tick that draws itself. */
export const DrawnCheck = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <motion.path d="M4 12.5l5.5 5.5L20 6.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35, ease: 'easeOut' }} />
  </svg>
);

/** Position in the list, or a tick once the question is finished. */
export const QuestionNumber = ({ n, done }: { n: number; done: boolean }) => (
  <span
    className={cn(
      'grid h-6 w-7 shrink-0 place-items-center font-mono text-xs tabular-nums',
      done ? 'text-success' : 'text-fg-subtle'
    )}
  >
    {done ? <><DrawnCheck size={15} /><span className="sr-only">Done</span></> : n}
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
      'group relative isolate flex w-full items-start gap-3 px-3 py-3.5 text-left transition-colors sm:px-4 3xl:px-6 3xl:py-5',
      !selected && 'hover:bg-surface-2'
    )}
  >
    {selected && <motion.span layoutId="selected-question" transition={spring} className="absolute inset-0 -z-10 border-l-[3px] border-brand bg-brand-soft" />}
    <QuestionNumber n={number} done={done} />
    <span className={cn('min-w-0 flex-1 text-sm leading-6 3xl:text-lg 3xl:leading-7 transition-transform duration-300 ease-out-quint', !selected && 'group-hover:translate-x-1', selected ? 'font-semibold' : 'font-medium')}>
      {renderInlineFormatting(title)}
    </span>
    <DifficultyLabel value={difficulty} className="shrink-0 leading-6" />
  </button>
);

export default QuestionCard;
