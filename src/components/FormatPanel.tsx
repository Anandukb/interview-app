import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import type { FORMATS } from '../lib/tracks';
import { formatIcon } from '../lib/tracks';
import { EASE_OUT, spring } from '../lib/motion';
import { shared } from '../lib/viewTransition';
import { DrawnCheck } from './QuestionCard';
import { ProgressSummary } from './TrackHeader';
import { TransitionLink } from './TransitionLink';

const after = (delay: number) => ({
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.35, delay, ease: EASE_OUT },
});

/** A card that turns over from question to answer. */
const TheoryDemo = () => (
  <div className="[perspective:700px]">
    <motion.div
      className="relative h-28 w-44 [transform-style:preserve-3d]"
      initial={{ rotateY: 0, rotateZ: -4 }}
      animate={{ rotateY: 180, rotateZ: 0 }}
      transition={{ duration: 0.8, delay: 0.55, ease: [0.65, 0, 0.35, 1] }}
    >
      <div className="absolute inset-0 grid place-items-center rounded-xl border border-border-strong bg-surface text-4xl font-extrabold text-fg [backface-visibility:hidden]">?</div>
      <div className="absolute inset-0 flex flex-col justify-center gap-2.5 rounded-xl bg-brand px-5 [backface-visibility:hidden] [transform:rotateY(180deg)]">
        {[100, 82, 58].map((width, i) => (
          <motion.span
            key={width}
            className="h-2 origin-left rounded-full bg-brand-fg/80"
            style={{ width: `${width}%` }}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.4, delay: 1.05 + i * 0.12, ease: EASE_OUT }}
          />
        ))}
      </div>
    </motion.div>
  </div>
);

/** A guess, then the real output. */
const OutputDemo = () => (
  <div className="w-52 space-y-2 font-mono text-[13px]">
    <motion.p {...after(0.1)} className="rounded-lg border border-border-strong bg-surface px-3 py-2">typeof null</motion.p>
    <motion.p {...after(0.6)} className="ml-6 w-fit rounded-lg bg-surface px-3 py-2 text-fg-subtle line-through">'null'</motion.p>
    <motion.p
      initial={{ opacity: 0, scale: 0.6 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ ...spring, delay: 1.15 }}
      className="ml-6 w-fit origin-left rounded-lg bg-brand px-3 py-2 font-bold text-brand-fg"
    >
      'object'
    </motion.p>
  </div>
);

/** Lines being written, then a tick. */
const CodingDemo = () => (
  <div className="relative w-48 rounded-xl border border-border-strong bg-surface p-4">
    <div className="space-y-2.5">
      {[{ w: 62, x: 0 }, { w: 74, x: 14 }, { w: 46, x: 14 }, { w: 24, x: 0 }].map(({ w, x }, i) => (
        <motion.span
          key={i}
          className={i === 0 ? 'block h-2 origin-left rounded-full bg-brand' : 'block h-2 origin-left rounded-full bg-border-strong'}
          style={{ width: `${w}%`, marginLeft: x }}
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.32, delay: 0.15 + i * 0.26, ease: 'linear' }}
        />
      ))}
    </div>
    <motion.span
      className="absolute -bottom-3 -right-3 grid h-9 w-9 place-items-center rounded-full bg-success text-surface"
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ ...spring, delay: 1.3 }}
    >
      <DrawnCheck size={18} />
    </motion.span>
  </div>
);

const DEMOS: Partial<Record<string, () => ReactNode>> = {
  theory: TheoryDemo,
  'output-prediction': OutputDemo,
  practical: CodingDemo,
};

interface FormatPanelProps {
  format: (typeof FORMATS)[number];
  to: string;
  ids: string[];
  index: number;
}

/** A practice format, with a small demo that replays when you point at it. */
export const FormatPanel = ({ format, to, ids, index }: FormatPanelProps) => {
  const [run, setRun] = useState(0);
  const Demo = DEMOS[format.kind];

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: index * 0.08, ease: EASE_OUT }}
    >
      <TransitionLink
        to={to}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') setRun((n) => n + 1); }}
        className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface transition-[border-color,translate,scale] duration-300 ease-out-quint hover:-translate-y-1.5 hover:border-brand active:scale-[0.98]"
      >
        <div key={run} aria-hidden className="grid h-52 place-items-center 3xl:h-72 bg-surface-3 transition-colors duration-300 group-hover:bg-brand-soft">
          {Demo && <Demo />}
        </div>
        <div className="flex flex-1 flex-col p-6 3xl:p-8">
          <h2 className="flex items-center gap-3 text-2xl font-bold 3xl:text-3xl">
            <span className="text-brand [&>svg]:h-6 [&>svg]:w-6" style={shared(`format-${format.kind}`)}>{formatIcon(format.kind)}</span>
            {format.name}
            <ArrowRight size={20} className="ml-auto text-fg-subtle transition-[translate,color] group-hover:translate-x-1 group-hover:text-brand" />
          </h2>
          <p className="mb-6 mt-2 text-sm text-fg-muted 3xl:text-lg">{format.desc}</p>
          <div className="mt-auto"><ProgressSummary ids={ids} verb={format.kind === 'theory' ? 'learned' : 'solved'} /></div>
        </div>
      </TransitionLink>
    </motion.div>
  );
};
