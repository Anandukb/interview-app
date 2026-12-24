import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { Heart, RotateCcw } from 'lucide-react';
import { highlightLines } from '../lib/highlight';
import { useTyping } from '../lib/useTyping';
import { spring } from '../lib/motion';
import { cn } from '../lib/cn';
import { CodeLine } from './CodeLine';

/** One printed line, and the source line that printed it. */
interface Output {
  line?: number;
  text: string;
  error?: boolean;
}

interface PreviewProps {
  /** Source lines finished so far. */
  typedLines: number;
  done: boolean;
}

interface Scene {
  file: string;
  language: string;
  code: string;
  panel: string;
  /** Printed one at a time once the code is written… */
  run?: Output[];
  /** …or a live result. */
  Preview?: (props: PreviewProps) => ReactNode;
}

const LikesPreview = ({ done }: PreviewProps) => {
  const [likes, setLikes] = useState(0);
  if (!done) return null;
  return (
    <div className="flex h-full flex-wrap items-center justify-center gap-4">
      <motion.button
        type="button"
        onClick={() => setLikes(likes + 1)}
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
        whileTap={{ scale: 0.92 }}
        transition={spring}
        className="flex h-12 items-center gap-2.5 rounded-xl bg-brand px-5 font-semibold text-brand-fg"
      >
        <motion.span key={likes} initial={likes ? { scale: 1.7 } : false} animate={{ scale: 1 }} transition={spring}>
          <Heart size={18} fill={likes ? 'currentColor' : 'none'} />
        </motion.span>
        <span className="tabular-nums">{likes} likes</span>
      </motion.button>
      {likes === 0 && <span className="text-sm text-fg-muted">Click it, it works</span>}
    </div>
  );
};

/** Moves as each declaration is finished. */
const StagePreview = ({ typedLines }: PreviewProps) => (
  <div
    className="flex h-full"
    style={{ justifyContent: typedLines > 2 ? 'center' : 'flex-start', alignItems: typedLines > 3 ? 'center' : 'flex-start' }}
  >
    <motion.div
      layout
      className="h-16 w-16 bg-brand"
      initial={false}
      animate={{ borderRadius: typedLines > 7 ? 32 : 6 }}
      transition={{ type: 'spring', stiffness: 170, damping: 18 }}
    />
  </div>
);

const DetailsPreview = ({ done }: PreviewProps) => {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setOpen(true), 700);
    return () => clearTimeout(timer);
  }, [done]);
  if (!done) return null;
  return (
    <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)} className="rise text-[15px]">
      <summary className="w-fit cursor-pointer font-semibold">What is the DOM?</summary>
      <p className="rise mt-2 pl-4 text-fg-muted">The page as a tree of objects that scripts can change.</p>
    </details>
  );
};

const PeoplePreview = ({ done }: PreviewProps) => done && (
  <ul className="space-y-1.5">
    {['Ada', 'Grace', 'Linus'].map((name, i) => (
      <li key={name} className="rise rounded-lg bg-surface-3 px-3 py-1.5 text-sm" style={{ '--i': i * 5 } as CSSProperties}>{name}</li>
    ))}
  </ul>
);

const SCENES: Record<string, Scene> = {
  react: {
    file: 'Likes.jsx',
    language: 'jsx',
    panel: 'Preview',
    Preview: LikesPreview,
    code: `function Likes() {
  const [n, setN] = useState(0);

  return (
    <button onClick={() => setN(n + 1)}>
      {n} likes
    </button>
  );
}`,
  },
  js: {
    file: 'order.js',
    language: 'js',
    panel: 'Console',
    code: `console.log('start');

setTimeout(() => console.log('timer'), 0);

Promise.resolve()
  .then(() => console.log('promise'));

console.log('end');`,
    run: [
      { line: 0, text: 'start' },
      { line: 7, text: 'end' },
      { line: 5, text: 'promise' },
      { line: 2, text: 'timer' },
    ],
  },
  ts: {
    file: 'user.ts',
    language: 'ts',
    panel: 'Problems',
    code: `interface User {
  name: string;
  age: number;
}

const ada: User = {
  name: 'Ada',
};`,
    run: [{ line: 5, text: "Property 'age' is missing in type '{ name: string; }' but required in type 'User'.", error: true }],
  },
  node: {
    file: 'server.js',
    language: 'js',
    panel: 'Terminal',
    code: `import { createServer } from 'node:http';

createServer((req, res) => {
  res.end('You asked for ' + req.url);
}).listen(3000);`,
    run: [
      { text: '$ curl localhost:3000/jobs' },
      { line: 3, text: 'You asked for /jobs' },
    ],
  },
  css: {
    file: 'stage.css',
    language: 'css',
    panel: 'Preview',
    Preview: StagePreview,
    code: `.stage {
  display: flex;
  justify-content: center;
  align-items: center;
}

.box {
  border-radius: 50%;
}`,
  },
  html: {
    file: 'faq.html',
    language: 'html',
    panel: 'Preview',
    Preview: DetailsPreview,
    code: `<details>
  <summary>What is the DOM?</summary>
  <p>
    The page as a tree of objects
    that scripts can change.
  </p>
</details>`,
  },
  'react-native': {
    file: 'People.jsx',
    language: 'jsx',
    panel: 'Preview',
    Preview: PeoplePreview,
    code: `<FlatList
  data={people}
  keyExtractor={(p) => p.id}
  renderItem={({ item }) => (
    <Text>{item.name}</Text>
  )}
/>`,
  },
};

/** Types a snippet for the given track, runs it and shows the result. */
export const LiveEditor = ({ track }: { track: string }) => {
  const [replays, setReplays] = useState(0);
  const key = SCENES[track] ? track : 'js';
  return <Session key={`${key}-${replays}`} scene={SCENES[key]} onReplay={() => setReplays(replays + 1)} />;
};

const Session = ({ scene, onReplay }: { scene: Scene; onReplay: () => void }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const seen = useInView(ref, { once: true, amount: 0.3 });
  const lines = useMemo(() => highlightLines(scene.code, scene.language), [scene]);
  /** Position of each line's first character. */
  const starts = useMemo(() => {
    const source = scene.code.split('\n');
    return source.map((_, i) => source.slice(0, i).join('\n').length + (i > 0 ? 1 : 0));
  }, [scene]);

  const typed = useTyping(scene.code.length, { play: seen });
  const done = typed >= scene.code.length;
  const typedLines = done ? starts.length : starts.filter((at, i) => i > 0 && at <= typed).length;

  const outputs = scene.run ?? [];
  const [stepped, setStepped] = useState(0);
  const printed = reduced ? outputs.length : stepped;
  const running = done && printed < outputs.length;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setStepped((n) => n + 1), 620);
    return () => clearTimeout(timer);
  }, [running, stepped]);

  const last = printed > 0 ? outputs[printed - 1] : undefined;
  const { Preview } = scene;

  return (
    <div ref={ref} className="dark overflow-hidden rounded-3xl border border-border-strong/50 bg-surface text-fg shadow-xl">
      <div className="flex h-12 items-center justify-between border-b border-border pl-5 pr-2 3xl:h-14">
        <span className="font-mono text-[13px] text-fg-muted 3xl:text-base">{scene.file}</span>
        <button
          type="button"
          onClick={onReplay}
          className="group flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-fg-muted transition-colors hover:bg-surface-3 hover:text-fg"
        >
          <RotateCcw size={13} className="transition-transform duration-500 ease-out-quint group-hover:-rotate-180" />
          Replay
        </button>
      </div>

      <pre tabIndex={0} aria-label={`Example: ${scene.file}`} className="code-block min-h-[18rem] !px-0 !text-[12px] !leading-7 sm:!text-[14px] 3xl:min-h-[25rem] 3xl:!text-[18px] 3xl:!leading-9">
        <code className="block w-max min-w-full">
          {lines.map((segments, i) => (
            <span key={i} className="relative block px-5">
              {last?.line === i && (
                <motion.span
                  layoutId="running-line"
                  transition={spring}
                  className={cn('absolute inset-0 border-l-2', last.error ? 'border-danger bg-danger/15' : 'border-brand bg-brand/15')}
                />
              )}
              <span className="relative">
                <CodeLine segments={segments} shown={typed - starts[i]} caret={!done && typedLines === i} />
              </span>
            </span>
          ))}
        </code>
      </pre>

      <div aria-hidden className={cn('h-0.5 bg-border', running && 'sweep')} />
      <div className="h-48 bg-bg-deep px-5 py-4 3xl:h-64">
        <h2 className="mb-3 text-xs font-medium tracking-normal text-fg-muted 3xl:text-sm">{scene.panel}</h2>
        {Preview ? (
          <div className="h-[8.25rem] 3xl:h-[12rem]"><Preview typedLines={typedLines} done={done} /></div>
        ) : (
          <ol className="font-mono text-[13px] leading-7 3xl:text-base 3xl:leading-9">
            {outputs.slice(0, printed).map((o) => (
              <li key={o.text} className={cn('rise', o.error && 'leading-6 text-danger')}>{o.text}</li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
};
