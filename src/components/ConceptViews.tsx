import { AnimatePresence, motion, type Transition } from 'framer-motion';
import { Check, Search } from 'lucide-react';
import { EASE_OUT, spring } from '../lib/motion';
import { cn } from '../lib/cn';

const soft: Transition = { type: 'spring', stiffness: 260, damping: 26 };

/** A value that rolls over when it changes. */
const Roll = ({ value, className }: { value: string | number; className?: string }) => (
  <span className={cn('relative inline-block overflow-hidden tabular-nums', className)}>
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span key={value} className="inline-block" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={soft}>
        {value}
      </motion.span>
    </AnimatePresence>
  </span>
);

/* ── Closures ─────────────────────────────────────────────────────────────── */

export interface ClosureState {
  /** createCounter is still running for this one. */
  making?: 'a' | 'b';
  calling?: 'a' | 'b';
  a?: number;
  b?: number;
}

export const ClosureView = ({ state }: { state: ClosureState }) => (
  <div className="grid h-full grid-cols-2 items-center gap-3 sm:gap-5">
    {(['a', 'b'] as const).map((name) => {
      const count = state[name];
      const making = state.making === name;
      const calling = state.calling === name;
      return (
        <div key={name} className="grid h-60 rounded-2xl border border-dashed border-border-strong p-2 sm:p-3">
          <AnimatePresence>
            {count !== undefined && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={soft}
                className={cn('flex flex-col rounded-xl border p-3 transition-colors duration-300', calling ? 'border-brand bg-brand-soft' : 'border-border bg-surface')}
              >
                <span className={cn('w-fit rounded-lg px-2 py-1 font-mono text-[13px] font-semibold transition-colors duration-300', calling ? 'bg-brand text-brand-fg' : 'bg-surface-3 text-fg')}>
                  {making ? 'createCounter()' : `${name}()`}
                </span>
                <span className="mt-auto text-xs text-fg-muted">{making ? 'creates' : 'remembers'}</span>
                <span className="flex items-baseline justify-between font-mono">
                  <span className="text-sm">count</span>
                  <Roll value={count} className="text-5xl font-bold text-brand sm:text-6xl" />
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      );
    })}
  </div>
);

/* ── References ───────────────────────────────────────────────────────────── */

export interface ReferenceState {
  vars: ('a' | 'b' | 'c')[];
  /** Likes on the first object, and on the copy. */
  first?: number;
  copy?: number;
  /** What was just written to. */
  hot?: 'first' | 'copy';
}

const VAR_Y = { a: 54, b: 150, c: 246 };
const OBJECT_Y = { first: 102, copy: 246 };

export const ReferenceView = ({ state }: { state: ReferenceState }) => (
  <svg viewBox="0 0 440 300" className="mx-auto h-full w-full max-w-[30rem] font-mono" role="img" aria-label={`Variables: ${state.vars.join(', ') || 'none yet'}`}>
    <AnimatePresence>
      {state.vars.map((name) => {
        const to = OBJECT_Y[name === 'c' ? 'copy' : 'first'];
        const lit = state.hot === (name === 'c' ? 'copy' : 'first');
        return (
          <motion.g key={name} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <motion.path
              d={`M84 ${VAR_Y[name]} C 160 ${VAR_Y[name]}, 170 ${to}, 244 ${to}`}
              fill="none"
              strokeWidth={3}
              strokeLinecap="round"
              className={cn('transition-[stroke] duration-300', lit ? 'stroke-brand' : 'stroke-border-strong')}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.6, delay: 0.1, ease: EASE_OUT }}
            />
            <motion.circle cx={244} cy={to} r={6} className="fill-brand" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...spring, delay: 0.55 }} />
            <rect x={20} y={VAR_Y[name] - 26} width={64} height={52} rx={14} className="fill-brand" />
            <text x={52} y={VAR_Y[name] + 8} textAnchor="middle" fontSize={24} fontWeight={700} className="fill-brand-fg">{name}</text>
          </motion.g>
        );
      })}
      {(['first', 'copy'] as const).map((which) => {
        const likes = state[which];
        if (likes === undefined) return null;
        const y = OBJECT_Y[which];
        const hot = state.hot === which;
        return (
          <motion.g key={which} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={soft}>
            <rect
              x={250} y={y - 38} width={176} height={76} rx={16} strokeWidth={2}
              className={cn('transition-[fill,stroke] duration-300', hot ? 'fill-brand-soft stroke-brand' : 'fill-surface stroke-border-strong')}
            />
            <text x={270} y={y + 7} fontSize={19} className="fill-fg-muted">likes:</text>
            <motion.text key={likes} x={384} y={y + 13} textAnchor="middle" fontSize={36} fontWeight={700} className="fill-fg" initial={{ opacity: 0, y: -14 }} animate={{ opacity: 1, y: 0 }} transition={soft}>
              {likes}
            </motion.text>
          </motion.g>
        );
      })}
    </AnimatePresence>
  </svg>
);

/* ── Debounce ─────────────────────────────────────────────────────────────── */

export interface DebounceState {
  text: string;
  timer: 'off' | 'running' | 'fired';
}

export const DebounceView = ({ state: { text, timer } }: { state: DebounceState }) => (
  <div className="mx-auto flex h-full max-w-md flex-col justify-center gap-5">
    <div className="flex h-14 items-center gap-3 rounded-2xl border border-border-strong bg-surface px-4 text-lg">
      <Search size={18} className="text-fg-subtle" />
      <span className="relative font-mono">
        {[...text].map((c, i) => (
          <motion.span key={i} className="inline-block" initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={soft}>{c}</motion.span>
        ))}
        {timer !== 'fired' && <span className="caret" />}
      </span>
    </div>

    <div>
      <div className="mb-2 flex justify-between text-sm">
        <span className="font-medium">Timer</span>
        <span className="text-fg-muted">{timer === 'running' ? (text.length > 1 ? 'started again' : 'started') : timer === 'fired' ? 'finished' : '300 ms'}</span>
      </div>
      <div className="h-4 overflow-hidden rounded-full bg-border">
        {/* Remounted by each key press, so it visibly starts over */}
        <motion.div
          key={timer === 'fired' ? 'fired' : text}
          className="h-full origin-left rounded-full bg-brand"
          initial={{ scaleX: timer === 'running' ? 1 : timer === 'fired' ? 0.45 : 0 }}
          animate={{ scaleX: timer === 'running' ? 0.45 : 0 }}
          transition={{ duration: timer === 'running' ? 2.6 : 0.6, ease: 'linear' }}
        />
      </div>
    </div>

    <dl className="grid grid-cols-2 gap-3">
      {[['Key presses', text.length, false], ['Requests sent', timer === 'fired' ? 1 : 0, timer === 'fired']].map(([label, value, hot]) => (
        <div key={String(label)} className={cn('rounded-2xl border p-4 transition-colors duration-300', hot ? 'border-brand bg-brand-soft' : 'border-border bg-surface')}>
          <dt className="text-sm text-fg-muted">{label}</dt>
          <dd><Roll value={Number(value)} className="text-4xl font-extrabold" /></dd>
        </div>
      ))}
    </dl>
  </div>
);

/* ── Re-renders ───────────────────────────────────────────────────────────── */

type NodeName = 'App' | 'Counter' | 'Logo';

export interface RenderState {
  n: number;
  renders: Record<NodeName, number>;
  running?: NodeName;
  /** Logo is wrapped in memo. */
  memo?: boolean;
  skipped?: boolean;
  page?: boolean;
}

const NODES: Record<NodeName, { x: number; y: number }> = {
  App: { x: 220, y: 56 },
  Counter: { x: 108, y: 216 },
  Logo: { x: 332, y: 216 },
};

export const RenderView = ({ state }: { state: RenderState }) => (
  <svg viewBox="0 0 440 300" className="mx-auto h-full w-full max-w-[30rem]" role="img" aria-label={`Renders: App ${state.renders.App}, Counter ${state.renders.Counter}, Logo ${state.renders.Logo}`}>
    {(['Counter', 'Logo'] as const).map((name) => {
      const d = `M220 94 C 220 150, ${NODES[name].x} 130, ${NODES[name].x} 178`;
      return (
        <g key={name} fill="none" strokeWidth={3} strokeLinecap="round">
          <path d={d} className="stroke-border-strong" strokeDasharray={name === 'Logo' && state.skipped ? '2 9' : undefined} />
          {state.running === name && (
            <motion.path d={d} className="stroke-brand" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, ease: EASE_OUT }} />
          )}
        </g>
      );
    })}
    {(Object.keys(NODES) as NodeName[]).map((name) => {
      const { x, y } = NODES[name];
      const running = state.running === name;
      const skipped = name === 'Logo' && state.skipped;
      const count = state.renders[name];
      return (
        <g key={name}>
          {running && (
            <motion.rect
              x={x - 92} y={y - 38} width={184} height={76} rx={18} fill="none" strokeWidth={3} className="stroke-brand"
              initial={{ opacity: 0.8, scale: 1 }} animate={{ opacity: 0, scale: 1.22 }} transition={{ duration: 0.8, delay: 0.25, ease: EASE_OUT }}
            />
          )}
          <rect
            x={x - 92} y={y - 38} width={184} height={76} rx={18} strokeWidth={2}
            strokeDasharray={skipped ? '6 6' : undefined}
            className={cn('transition-[fill,stroke] duration-300', running ? 'fill-brand stroke-brand' : 'fill-surface stroke-border-strong')}
          />
          <text x={x} y={y - 4} textAnchor="middle" fontSize={20} fontWeight={700} className={cn('font-mono transition-[fill] duration-300', running ? 'fill-brand-fg' : 'fill-fg')}>
            {name === 'Logo' && state.memo ? 'memo(Logo)' : name}
          </text>
          <text x={x} y={y + 21} textAnchor="middle" fontSize={15} className={cn('transition-[fill] duration-300', running ? 'fill-brand-fg' : 'fill-fg-muted')}>
            {skipped ? 'skipped' : `rendered ${count} ${count === 1 ? 'time' : 'times'}`}
          </text>
        </g>
      );
    })}
    <text x={332} y={62} fontSize={18} className="fill-fg-muted font-mono">n = <tspan fontWeight={700} className="fill-brand">{state.n}</tspan></text>
    {state.page && (
      <motion.text x={108} y={284} textAnchor="middle" fontSize={15} fontWeight={600} className="fill-brand" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={soft}>
        page updated here
      </motion.text>
    )}
  </svg>
);

/* ── Keys ─────────────────────────────────────────────────────────────────── */

export interface KeysState {
  added?: boolean;
  ticked?: boolean;
  focus?: 'index' | 'id';
}

const ITEMS = [{ id: 'm1', name: 'Milk' }, { id: 'b2', name: 'Bread' }];
const EGGS = { id: 'e3', name: 'Eggs' };

/** Rows are really keyed the way each list says, so React does the moving. */
const KeyedList = ({ by, state }: { by: 'index' | 'id'; state: KeysState }) => {
  const items = state.added ? [EGGS, ...ITEMS] : ITEMS;
  const tickedKey = by === 'index' ? '0' : 'm1';
  const wrong = by === 'index' && state.added;
  return (
    <div className={cn('rounded-2xl border p-2.5 transition-colors duration-300 sm:p-3', state.focus === by ? 'border-brand bg-brand-soft' : 'border-border')}>
      <h3 className="mb-2.5 font-mono text-[13px] font-semibold tracking-normal">{by === 'index' ? 'key={i}' : 'key={item.id}'}</h3>
      <ul className="h-[10.5rem] space-y-2">
        <AnimatePresence initial={false}>
          {items.map((item, i) => {
            const key = by === 'index' ? String(i) : item.id;
            const ticked = state.ticked && key === tickedKey;
            return (
              <motion.li
                key={key}
                layout
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={soft}
                className="flex h-12 items-center gap-2.5 rounded-xl border border-border bg-surface px-3"
              >
                <span
                  className={cn(
                    'grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors',
                    ticked ? (wrong ? 'border-danger bg-danger text-surface' : 'border-success bg-success text-surface') : 'border-border-strong'
                  )}
                >
                  {ticked && <Check size={14} strokeWidth={3.5} />}
                </span>
                <span className="text-[15px] font-medium">{item.name}</span>
                <span className="ml-auto font-mono text-xs text-fg-subtle">{key}</span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
};

export const KeysView = ({ state }: { state: KeysState }) => (
  <div className="grid h-full grid-cols-2 content-center gap-2.5 sm:gap-4">
    <KeyedList by="index" state={state} />
    <KeyedList by="id" state={state} />
  </div>
);
