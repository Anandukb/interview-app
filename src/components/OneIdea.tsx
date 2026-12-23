import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import { highlightLines, type Segment } from '../lib/highlight';
import { EASE_OUT, spring } from '../lib/motion';
import { FORMATS, formatIcon } from '../lib/tracks';
import { onTabKeys } from '../lib/tabKeys';
import { cn } from '../lib/cn';
import { CodeLine } from './CodeLine';

interface Step {
  ask: string;
  /** [id, code]. A line keeps its id between steps, so it moves instead of being redrawn. */
  lines: [id: string, code: string][];
  /** Ids of the lines to point at. */
  focus: string[];
  panel: string;
  result: ReactNode;
}

const Printed = ({ children, i }: { children: ReactNode; i: number }) => (
  <li className="rise flex gap-3" style={{ '--i': i * 4 } as CSSProperties}>{children}</li>
);

/** In FORMATS order: theory, output prediction, coding. */
const STEPS: Step[] = [
  {
    ask: 'What is a closure?',
    lines: [
      ['open', 'function createCounter() {'],
      ['count', '  let count = 0;'],
      ['return', '  return () => ++count;'],
      ['close', '}'],
    ],
    focus: ['count', 'return'],
    panel: 'Answer',
    result: (
      <p className="rise max-w-[52ch] text-[15px]">
        A function that keeps access to the variables around it. The arrow function can still use
        count after createCounter has returned.
      </p>
    ),
  },
  {
    ask: 'What does this log?',
    lines: [
      ['open', 'function createCounter() {'],
      ['count', '  let count = 0;'],
      ['return', '  return () => ++count;'],
      ['close', '}'],
      ['gap', ''],
      ['make', 'const next = createCounter();'],
      ['log', 'console.log(next(), next());'],
    ],
    focus: ['log'],
    panel: 'Console',
    result: <ol className="font-mono text-[15px]"><Printed i={3}>1 2</Printed></ol>,
  },
  {
    ask: 'Now add a way to reset it.',
    lines: [
      ['open', 'function createCounter() {'],
      ['count', '  let count = 0;'],
      ['object', '  return {'],
      ['return', '    next: () => ++count,'],
      ['reset', '    reset: () => { count = 0; },'],
      ['end', '  };'],
      ['close', '}'],
    ],
    focus: ['reset'],
    panel: 'Console',
    result: (
      <ol className="font-mono text-[13px] leading-6">
        {[['next()', '1'], ['next()', '2'], ['reset()', ''], ['next()', '1']].map(([call, value], i) => (
          <Printed key={i} i={i}><span className="w-32 text-fg-muted">counter.{call}</span>{value}</Printed>
        ))}
      </ol>
    ),
  },
];

const HIGHLIGHTED: Segment[][][] = STEPS.map((s) => highlightLines(s.lines.map(([, code]) => code).join('\n'), 'js'));

/** One snippet asked about in each practice format. Plays through once, then waits. */
export const OneIdea = () => {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const inView = useInView(ref, { amount: 0.5 });
  const [active, setActive] = useState(0);
  const [touched, setTouched] = useState(false);
  const playing = inView && !touched && !reduced && active < STEPS.length - 1;
  const step = STEPS[active];

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => setActive((i) => i + 1), 4200);
    return () => clearTimeout(timer);
  }, [playing, active]);

  const choose = (i: number) => {
    setTouched(true);
    setActive(i);
  };
  return (
    <div ref={ref} className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-12">
      <div role="tablist" aria-label="Kinds of question" onKeyDown={(e) => onTabKeys(e, active, choose)} className="space-y-2">
        {FORMATS.map((f, i) => {
          const selected = i === active;
          return (
            <button
              key={f.kind}
              type="button"
              role="tab"
              id={`idea-tab-${i}`}
              aria-selected={selected}
              aria-controls="idea-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => choose(i)}
              className={cn('relative isolate block w-full rounded-2xl px-5 py-3.5 text-left lg:py-5 transition-colors', !selected && 'text-fg-muted hover:text-fg')}
            >
              {selected && <motion.span layoutId="idea-tab" transition={spring} className="absolute inset-0 -z-10 rounded-2xl border border-brand/40 bg-brand-soft" />}
              <span className="flex items-center gap-3 text-lg font-bold">
                <span className={cn(selected && 'text-brand')}>{formatIcon(f.kind)}</span>
                {f.name}
              </span>
              <span className={cn('mt-1.5 text-[15px] text-fg-muted lg:block', selected ? 'block' : 'hidden')}>{f.desc}</span>
            </button>
          );
        })}
      </div>

      <div id="idea-panel" role="tabpanel" aria-labelledby={`idea-tab-${active}`} className="dark min-w-0 overflow-hidden rounded-3xl bg-surface text-fg shadow-xl">
        <div className="relative h-16 border-b border-border px-5 sm:px-7">
          <AnimatePresence initial={false}>
            <motion.h3
              key={active}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.35, ease: EASE_OUT }}
              className="absolute inset-y-0 flex items-center text-lg font-bold sm:text-xl"
            >
              {step.ask}
            </motion.h3>
          </AnimatePresence>
        </div>

        <pre tabIndex={0} className="code-block h-[16.75rem] !px-0 !py-6 !text-[12px] !leading-[1.95rem] sm:!text-[15px]">
          <code className="relative block w-max min-w-full">
            <AnimatePresence initial={false} mode="popLayout">
              {step.lines.map(([id], i) => (
                <motion.span
                  key={id}
                  layout="position"
                  initial={{ opacity: 0, x: 28 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ duration: 0.5, ease: EASE_OUT, opacity: { delay: 0.12, duration: 0.3 } }}
                  className={cn('block border-l-2 px-5 transition-colors duration-500 sm:px-7', step.focus.includes(id) ? 'border-brand bg-brand/15' : 'border-transparent')}
                >
                  <CodeLine segments={HIGHLIGHTED[active][i] ?? []} />
                </motion.span>
              ))}
            </AnimatePresence>
          </code>
        </pre>

        <div key={active} className="h-40 border-t border-border bg-bg-deep px-5 py-4 sm:px-7">
          <h4 className="mb-2 text-xs font-medium tracking-normal text-fg-muted">{step.panel}</h4>
          {step.result}
        </div>
      </div>
    </div>
  );
};
