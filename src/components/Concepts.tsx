import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { CONCEPTS, type Concept } from '../lib/concepts';
import { spring } from '../lib/motion';
import { onTabKeys } from '../lib/tabKeys';
import { useSteps } from '../lib/useSteps';
import { cn } from '../lib/cn';
import { StepControls } from './StepControls';
import { SteppedCode } from './SteppedCode';
import { TransitionLink } from './TransitionLink';
import { Button } from './ui/Button';

/** Pick a topic and watch its code run, one explained step at a time. */
export const Concepts = () => {
  const [active, setActive] = useState(0);
  const concept = CONCEPTS[active];
  const tabs = useRef<HTMLDivElement>(null);

  const choose = (i: number) => {
    setActive(i);
    // The row scrolls sideways on phones.
    const row = tabs.current;
    const tab = row?.children[i] as HTMLElement | undefined;
    if (row && tab) row.scrollTo({ left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
  };
  const next = () => {
    choose(active + 1);
    // The button that was pressed is about to go.
    (tabs.current?.children[active + 1] as HTMLElement | undefined)?.focus({ preventScroll: true });
  };

  return (
    <>
      <div
        ref={tabs}
        role="tablist"
        aria-label="Topics"
        onKeyDown={(e) => onTabKeys(e, active, choose)}
        className="relative -mx-4 mb-3 flex gap-1 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:gap-2 sm:px-0"
      >
        {CONCEPTS.map((c, i) => {
          const selected = i === active;
          return (
            <button
              key={c.id}
              type="button"
              role="tab"
              id={`concept-tab-${c.id}`}
              aria-selected={selected}
              aria-controls="concept-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => choose(i)}
              className={cn(
                'relative isolate h-11 shrink-0 rounded-xl px-4 text-[15px] font-medium transition-[color,scale] active:scale-95',
                selected ? 'text-brand-fg' : 'text-fg-muted hover:text-fg'
              )}
            >
              {selected && <motion.span layoutId="concept-tab" transition={spring} className="absolute inset-0 -z-10 rounded-xl bg-brand" />}
              {c.name}
            </button>
          );
        })}
      </div>
      <Player
        key={concept.id}
        concept={concept}
        next={CONCEPTS[active + 1]?.name}
        onNext={next}
      />
    </>
  );
};

const Player = ({ concept, next, onNext }: { concept: Concept; next?: string; onNext: () => void }) => {
  const ref = useRef<HTMLDivElement>(null);
  const steps = useSteps(ref, concept.durations);
  const { line, note } = concept.steps[steps.at];

  return (
    <div
      ref={ref}
      id="concept-panel"
      role="tabpanel"
      aria-labelledby={`concept-tab-${concept.id}`}
      className="grid overflow-hidden rounded-3xl border border-border bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
    >
      <SteppedCode
        code={concept.code}
        line={line}
        className="order-last border-t border-border !py-4 !text-[11.5px] !leading-6 sm:!text-[14px] sm:!leading-7 lg:order-none lg:grid lg:content-center lg:border-r lg:border-t-0 lg:!text-[15px]"
      />
      <div className="h-[19rem] bg-surface-3 p-3 sm:h-[24rem] sm:p-6">{concept.view(steps.at)}</div>

      <div className="border-t border-border lg:col-span-2">
        {/* One segment per step */}
        <div aria-hidden className="flex gap-1 px-5 pt-4 sm:px-7">
          {concept.steps.map((_, i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-border">
              <span className={cn('block h-full origin-left bg-brand transition-transform duration-500 ease-out-quint', i <= steps.at ? 'scale-x-100' : 'scale-x-0')} />
            </span>
          ))}
        </div>
        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-7 sm:py-5">
          <p aria-live={steps.playing ? 'off' : 'polite'} className="min-h-[4.5rem] flex-1 text-[17px] font-semibold leading-6 sm:min-h-12 sm:content-center sm:text-xl sm:leading-7">
            <motion.span key={steps.at} className="block" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
              {note}
            </motion.span>
          </p>
          <div className="flex min-h-10 items-center justify-between gap-3">
            <StepControls steps={steps} />
            {steps.ended && (next ? (
              <Button className="rise" onClick={onNext}>Next: {next}</Button>
            ) : (
              <TransitionLink to={`/${concept.track}`} className="rise group inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                Practise this <ArrowRight size={15} className="transition-transform group-hover:translate-x-1" />
              </TransitionLink>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
