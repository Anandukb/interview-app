import { useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { renderFormattedAnswer } from '../lib/markdown';
import { setDone } from '../lib/progress';
import { cn } from '../lib/cn';
import type { AdminQuestion } from '../admin/types';
import { CodeBlock } from './CodeBlock';
import { Button } from './ui/Button';

interface OutputChallengeProps {
  question: AdminQuestion;
  language?: string;
  onNext?: () => void;
  /** Code above the options instead of beside them. */
  stacked?: boolean;
}

/**
 * A snippet plus its options. One expected line is answered with one click;
 * several lines are answered by picking options in the order they are logged.
 */
export const OutputChallenge = ({ question, language, onNext, stacked }: OutputChallengeProps) => {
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
    <div className={cn('grid items-start gap-4', !stacked && 'xl:grid-cols-2')}>
      <CodeBlock
        code={question.code}
        language={language}
        className={cn('rounded-2xl border border-border bg-surface', stacked && 'max-h-80 overflow-y-auto')}
      />

      <div className="space-y-5">
        <div>
          <h2 className="mb-3 text-sm font-semibold">
            {ordered ? 'Pick the lines in the order they are logged' : 'What does this output?'}
          </h2>
          <div className="flex flex-wrap gap-2">
            {options.map((option, i) => (
              <button
                key={i}
                type="button"
                disabled={checked}
                onClick={() => pick(option)}
                className={cn(
                  'min-h-10 max-w-full break-words rounded-lg border px-3 py-2 text-left font-mono text-[13px]',
                  'transition-colors disabled:cursor-default',
                  optionTone(option)
                )}
              >
                {option}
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
                  <li key={i} className="flex items-center gap-3 py-1 pl-4 pr-2 font-mono text-[13px]">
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
                  </li>
                ))}
              </ol>
            )}
            <div className="border-t border-border p-3">
              <Button className="w-full" disabled={picked.length === 0} onClick={() => check(picked)}>Check answer</Button>
            </div>
          </div>
        )}

        {checked && (
          <div role="status" className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <h3 className={cn('text-lg font-bold', isCorrect ? 'text-success' : 'text-danger')}>
              {isCorrect ? 'Correct' : 'Not quite'}
            </h3>

            {!isCorrect && ordered && (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <OutputLines label="You picked" lines={picked} compareTo={expected} />
                <OutputLines label="Actual output" lines={expected} />
              </div>
            )}

            {question.answer && (
              <div className="mt-1 max-w-[70ch] text-sm">{renderFormattedAnswer(question.answer)}</div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {onNext && <Button onClick={onNext}>Next question</Button>}
              {!isCorrect && <Button variant="secondary" onClick={reset}>Try again</Button>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const OutputLines = ({ label, lines, compareTo }: { label: string; lines: string[]; compareTo?: string[] }) => (
  <div className="rounded-lg bg-surface-3 px-3 py-2.5">
    <h4 className="mb-1.5 text-xs font-medium text-fg-muted">{label}</h4>
    <ol className="font-mono text-[13px] leading-6">
      {lines.map((line, i) => (
        <li key={i} className={cn('break-words', compareTo && compareTo[i] !== line && 'text-danger')}>{line}</li>
      ))}
    </ol>
  </div>
);
