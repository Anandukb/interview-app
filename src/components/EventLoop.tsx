import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { LayoutGroup, motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { LOOP_CODE, LOOP_STEPS, type LoopState, type Token } from '../lib/eventLoop';
import { useSteps } from '../lib/useSteps';
import { cn } from '../lib/cn';
import { StepControls } from './StepControls';
import { SteppedCode } from './SteppedCode';

const TONE: Record<Token, string> = {
  start: 'border-border-strong bg-surface-3 text-fg',
  end: 'border-border-strong bg-surface-3 text-fg',
  promise: 'border-brand/60 bg-brand/20 text-brand',
  timeout: 'border-brand-2/60 bg-brand-2/10 text-brand-2',
};

/** Shared by id, so a callback visibly travels from one queue to the next. */
const Chip = ({ id, isNew }: { id: Token; isNew: boolean }) => (
  <motion.span
    layoutId={id}
    initial={isNew ? { opacity: 0, scale: 0.6 } : false}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ type: 'spring', stiffness: 260, damping: 26 }}
    className={cn('relative z-10 inline-flex h-8 items-center rounded-lg border px-2 font-mono text-[13px] sm:px-2.5', TONE[id])}
  >
    {id}
  </motion.span>
);

const Slot = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="min-w-0 rounded-xl border border-border bg-surface-2 p-2.5 sm:p-3">
    <h3 className="mb-2.5 text-xs font-medium tracking-normal text-fg-muted">{title}</h3>
    <div className="h-8">{children}</div>
  </div>
);

/** The stack, both queues and the console. */
export const LoopView = ({ state, before }: { state: LoopState; before?: LoopState }) => {
  // Only pops in the first time. After that it travels.
  const chip = (id: Token) => (
    <Chip key={id} id={id} isNew={!before || ![before.stack, before.micro, before.task, ...before.out].includes(id)} />
  );
  return (
    <LayoutGroup>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <Slot title="Call stack">{state.stack && chip(state.stack)}</Slot>
        <Slot title="Microtasks">{state.micro && chip(state.micro)}</Slot>
        <Slot title="Tasks">{state.task && chip(state.task)}</Slot>
      </div>
      <div className="mt-3 rounded-xl border border-border bg-bg-deep p-3">
        <h3 className="mb-2.5 text-xs font-medium tracking-normal text-fg-muted">Console</h3>
        <div className="flex min-h-[4.5rem] flex-wrap content-start gap-2 sm:min-h-8">{state.out.map(chip)}</div>
      </div>
    </LayoutGroup>
  );
};

/** Resting tilt in degrees. Flat on small screens and for reduced motion. */
const TILT = { x: 5, y: -9 };
const DURATIONS = LOOP_STEPS.map((_, i) => (i === 0 ? 1100 : 1700));

/** The event loop on its own, leaning towards the pointer. */
export const EventLoop = ({ className }: { className?: string }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const steps = useSteps(ref, DURATIONS);
  const { line, note, state } = LOOP_STEPS[steps.at];

  // Straight to springs, so no re-renders.
  const [flat] = useState(() => !!reduced || !window.matchMedia('(min-width: 1024px)').matches);
  const rotateX = useSpring(useMotionValue(flat ? 0 : TILT.x), { stiffness: 120, damping: 20 });
  const rotateY = useSpring(useMotionValue(flat ? 0 : TILT.y), { stiffness: 120, damping: 20 });
  const lean = (e: PointerEvent<HTMLDivElement>) => {
    if (flat || e.pointerType !== 'mouse') return;
    const box = e.currentTarget.getBoundingClientRect();
    rotateY.set(((e.clientX - box.left) / box.width - 0.5) * 10);
    rotateX.set((0.5 - (e.clientY - box.top) / box.height) * 8);
  };
  const rest = () => {
    if (flat) return;
    rotateX.set(TILT.x);
    rotateY.set(TILT.y);
  };

  return (
    <div ref={ref} onPointerMove={lean} onPointerLeave={rest} className={cn('[perspective:1400px]', className)}>
      <motion.div style={{ rotateX, rotateY }} className="rounded-3xl border border-border-strong/60 bg-surface p-3 shadow-xl sm:p-4">
        <SteppedCode code={LOOP_CODE} line={line} className="mb-3 rounded-xl border border-border bg-bg-deep !py-3 !leading-7" />
        <LoopView state={state} before={LOOP_STEPS[steps.at - 1]?.state} />
        <div className="mt-3 flex items-center gap-3 pl-1">
          <p className="min-h-10 flex-1 text-sm leading-5 text-fg-muted sm:min-h-0">{note}</p>
          <StepControls steps={steps} />
        </div>
      </motion.div>
    </div>
  );
};
