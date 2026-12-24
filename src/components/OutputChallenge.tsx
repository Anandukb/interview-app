import { useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { RotateCcw, X } from 'lucide-react';
import { renderFormattedAnswer } from '../lib/markdown';
import { setDone } from '../lib/progress';
import { collapse, EASE_OUT, spring } from '../lib/motion';
import { cn } from '../lib/cn';
import type { AdminQuestion } from '../admin/types';
import { Burst } from './Burst';
import { CodeBlock } from './CodeBlock';
import { Button } from './ui/Button';

interface OutputChallengeProps {
  question: AdminQuestion;
  language?: string;
  onNext?: () => void;
  /** Larger type and answers in a grid, for the home page. */
  featured?: boolean;
}

/**
 * A snippet plus its options. One expected line is answered with one click;
 * several lines are answered by picking options in the order they are logged.
 */
export const OutputChallenge = ({ question, language, onNext, featured }: OutputChallengeProps) => {
  const [picked, setPicked] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);

  const expected = question.expectedOutput.split('\n').map((s) => s.trim()).filter(Boolean);
  const options = question.options.map((o) => o.label);
  const ordered = expected.length > 1;
  const isCorrect = picked.join('\n') === expected.join('\n');

  const check = (answer: string[]) => {
    setChecked(true);
    if (answer.join('\n') === expected.join('\n')) setDone(question.id, true);
  };

  const pick = (option: string) => {
    if (ordered) {
      setPicked((prev) => [...prev, option]);
    } else {
      setPicked([option]);
      check([option]);
    }
  };

  const reset = () => {
    setPicked([]);
    setChecked(false);
  };

  const optionTone = (option: string) => {
    if (!checked || ordered) return 'border-border bg-surface enabled:hover:border-brand enabled:hover:bg-brand-soft';
    if (option === expected[0]) return 'border-success bg-success/10 text-success';
    if (picked.includes(option)) return 'border-danger bg-danger/10 text-danger';
    return 'border-border text-fg-subtle';
  };

  return (
    <div className={cn('grid gap-4', featured ? 'lg:grid-cols-2' : 'items-start xl:grid-cols-2')}>
      {featured ? (
        <div className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-border bg-surface lg:min-h-72 3xl:min-h-[28rem]">
          <CodeBlock code={question.code} language={language} className="grid flex-1 content-center !p-6 !text-base sm:!p-10 sm:!text-lg 3xl:!p-14 3xl:!text-2xl" />
          {/* Answering runs the snippet */}
          <AnimatePresence initial={false}>
            {checked && (
              <motion.div variants={collapse} initial="hidden" animate="show" exit="hidden" className="overflow-hidden">
                <div className="border-t border-border bg-surface-3 px-6 py-4 font-mono text-[15px] sm:px-10 3xl:px-14 3xl:text-xl">
                  <h3 className="mb-1 font-sans text-xs font-medium tracking-normal text-fg-muted">Console</h3>
                  <motion.p initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ ...spring, delay: 0.35 }} className="whitespace-pre-line break-words">
                    {expected.join('\n')}
                  </motion.p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        <CodeBlock code={question.code} language={language} className="rounded-2xl border border-border bg-surface" />
      )}

      <div className={cn('min-w-0 space-y-5', featured && 'flex flex-col justify-center rounded-3xl border border-border bg-surface p-6 sm:p-8 3xl:p-12')}>
        <div>
          <h2 className={cn('mb-3 font-semibold', featured ? 'text-lg 3xl:text-2xl' : 'text-sm')}>
            {ordered ? 'Pick the lines in the order they are logged' : 'What does this output?'}
          </h2>
          <div className={featured ? 'grid gap-2.5 sm:grid-cols-2' : 'flex flex-wrap gap-2'}>
            {options.map((option, i) => (
              <button
                key={i}
                type="button"
                disabled={checked}
                onClick={() => pick(option)}
                className={cn(
                  'relative max-w-full break-words border text-left font-mono',
                  featured ? 'min-h-14 rounded-xl px-4 py-3 text-[15px] 3xl:min-h-20 3xl:px-6 3xl:text-xl' : 'min-h-10 rounded-lg px-3 py-2 text-[13px]',
                  'transition-[color,background-color,border-color,scale,translate] duration-200',
                  'enabled:hover:-translate-y-0.5 enabled:active:scale-95 disabled:cursor-default',
                  optionTone(option),
                  checked && !ordered && !isCorrect && picked.includes(option) && 'shake'
                )}
              >
                {option}
                {checked && !ordered && isCorrect && option === expected[0] && <Burst />}
              </button>
            ))}
          </div>
        </div>

        {ordered && !checked && (
          <div className="rounded-2xl border border-border bg-surface">
            <div className="flex h-11 items-center justify-between border-b border-border pl-4 pr-2">
              <h3 className="text-sm font-semibold">Your output</h3>
              {picked.length > 0 && (
                <Button variant="ghost" size="sm" onClick={reset} leftIcon={<RotateCcw size={13} />}>Clear</Button>
              )}
            </div>
            {picked.length === 0 ? (
              <p className="px-4 py-6 text-sm text-fg-subtle">Nothing picked yet. An option can be used more than once.</p>
            ) : (
              <ol className="py-2">
                {picked.map((option, i) => (
                  <motion.li key={i} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={spring} className="flex items-center gap-3 py-1 pl-4 pr-2 font-mono text-[13px]">
                    <span className="w-4 text-right tabular-nums text-fg-subtle">{i + 1}</span>
                    <span className="min-w-0 flex-1 break-words">{option}</span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove line ${i + 1}`}
                      onClick={() => setPicked((prev) => prev.filter((_, idx) => idx !== i))}
                    >
                      <X size={14} />
                    </Button>
                  </motion.li>
                ))}
              </ol>
            )}
            <div className="border-t border-border p-3">
              <Button className="w-full" disabled={picked.length === 0} onClick={() => check(picked)}>Check answer</Button>
            </div>
          </div>
        )}

        <AnimatePresence initial={false}>
        {checked && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
            className={cn(featured ? 'border-t border-border pt-5' : 'rounded-2xl border border-border bg-surface p-4 sm:p-5')}
          >
            <h3 className={cn('relative w-fit text-xl font-bold', isCorrect ? 'text-success' : 'text-danger')}>
              {isCorrect ? 'Correct' : 'Not quite'}
              {isCorrect && ordered && <Burst />}
            </h3>

            {!isCorrect && ordered && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <OutputLines label="You picked" lines={picked} compareTo={expected} />
                <OutputLines label="Actual output" lines={expected} />
              </div>
            )}

            {question.answer && (
              <div className="mt-1 max-w-[70ch] text-sm 3xl:text-lg">{renderFormattedAnswer(question.answer)}</div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {onNext && <Button onClick={onNext}>Next question</Button>}
              {!isCorrect && <Button variant="secondary" onClick={reset}>Try again</Button>}
            </div>
          </motion.div>
        )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const OutputLines = ({ label, lines, compareTo }: { label: string; lines: string[]; compareTo?: string[] }) => (
  <div className="rounded-lg bg-surface-3 px-3 py-2.5">
    <h4 className="mb-1.5 text-xs font-medium text-fg-muted">{label}</h4>
    <ol className="font-mono text-[13px] leading-6">
      {lines.map((line, i) => (
        <li key={i} style={{ '--i': i * 3 } as CSSProperties} className={cn('rise break-words', compareTo && compareTo[i] !== line && 'text-danger')}>{line}</li>
      ))}
    </ol>
  </div>
);
