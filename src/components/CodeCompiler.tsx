import { Component, useEffect, useRef, useState, type ComponentType, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Editor from '@monaco-editor/react';
import { Lightbulb, Play, RotateCcw } from 'lucide-react';
import { useTheme } from '../theme/ThemeProvider';
import { loadBabel, runCode } from '../lib/runCode';
import { setDone, useDone } from '../lib/progress';
import { collapse, spring } from '../lib/motion';
import { cn } from '../lib/cn';
import { Burst } from './Burst';
import { DrawnCheck } from './QuestionCard';
import { Button } from './ui/Button';

interface CodeCompilerProps {
  questionId: string;
  initialCode: string;
  answerCode: string;
  hint: string;
  language: 'javascript' | 'typescript';
  /** Render the React component the code defines. */
  preview?: boolean;
}

type FileName = 'yours' | 'solution';

/** Remount with a `key` to load another question. */
const CodeCompiler = ({ questionId, initialCode, answerCode, hint, language, preview = false }: CodeCompilerProps) => {
  const { resolvedMode } = useTheme();
  const done = useDone().has(questionId);
  const [code, setCode] = useState(initialCode);
  const [file, setFile] = useState<FileName>('yours');
  const [solutionOpen, setSolutionOpen] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [running, setRunning] = useState(false);
  const [lines, setLines] = useState<{ text: string; error?: boolean }[] | null>(null);
  const [result, setResult] = useState<{ run: number; Component: ComponentType } | null>(null);
  const runId = useRef(0);

  // Warm up the compiler. A failure here is reported when the user presses Run.
  useEffect(() => { loadBabel().catch(() => {}); }, []);
  // Logs from timers that outlive this editor belong to no one.
  useEffect(() => () => { runId.current = -1; }, []);

  const run = async () => {
    const id = ++runId.current;
    const append = (text: string, error = false) => {
      if (runId.current === id) setLines((prev) => [...(prev ?? []), { text, error }]);
    };
    setLines([]);
    setResult(null);
    setRunning(true);
    try {
      const Component = await runCode({
        source: file === 'yours' ? code : answerCode,
        typescript: language === 'typescript',
        preview,
        onLog: append,
      });
      if (runId.current === id && Component) setResult({ run: id, Component });
    } catch (err) {
      append(err instanceof Error ? `${err.name}: ${err.message}` : String(err), true);
    } finally {
      if (runId.current === id) setRunning(false);
    }
  };

  const showSolution = () => {
    setSolutionOpen(true);
    setFile('solution');
  };

  return (
    <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-surface lg:min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2 px-2 py-2">
        <div className="flex items-center gap-1">
          <FileTab active={file === 'yours'} onClick={() => setFile('yours')}>Your code</FileTab>
          {solutionOpen && (
            <FileTab active={file === 'solution'} onClick={() => setFile('solution')}>Solution</FileTab>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {code !== initialCode && file === 'yours' && (
            <Button variant="ghost" size="sm" onClick={() => setCode(initialCode)} leftIcon={<RotateCcw size={14} />}>Reset</Button>
          )}
          {hint && (
            <Button variant="ghost" size="sm" aria-expanded={showHint} onClick={() => setShowHint(!showHint)} leftIcon={<Lightbulb size={14} />}>
              {showHint ? 'Hide hint' : 'Hint'}
            </Button>
          )}
          {!solutionOpen && answerCode && <Button variant="ghost" size="sm" onClick={showSolution}>Show solution</Button>}
          <Button
            variant="secondary"
            size="sm"
            aria-pressed={done}
            onClick={() => { setDone(questionId, !done); setCelebrate(!done); }}
            className="relative"
            leftIcon={done ? <span className="text-success"><DrawnCheck size={14} /></span> : undefined}
          >
            {done ? 'Solved' : 'Mark solved'}
            {done && celebrate && <Burst />}
          </Button>
          <Button size="sm" onClick={run} loading={running} leftIcon={<Play size={14} />}>Run</Button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {showHint && (
          <motion.div variants={collapse} initial="hidden" animate="show" exit="hidden" className="shrink-0 overflow-hidden">
            <p className="border-b border-border bg-warning/8 px-4 py-3 text-sm leading-relaxed">{hint}</p>
          </motion.div>
        )}
      </AnimatePresence>
      <div aria-hidden className={cn('h-0.5 shrink-0', running && 'sweep')} />

      <div className="grid flex-1 lg:min-h-0 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="h-[26rem] min-w-0 lg:h-auto lg:min-h-0">
          <Editor
            path={`${questionId}-${file}.${language === 'typescript' ? 'tsx' : 'jsx'}`}
            language={language}
            theme={resolvedMode === 'dark' ? 'inthack-dark' : 'light'}
            value={file === 'yours' ? code : answerCode}
            onChange={(value) => { if (file === 'yours') setCode(value ?? ''); }}
            beforeMount={(monaco) => {
              monaco.editor.defineTheme('inthack-dark', {
                base: 'vs-dark',
                inherit: true,
                rules: [],
                colors: { 'editor.background': '#1A1D23' }, // --surface
              });
              // The editor has no React type definitions, so its errors would be noise.
              const off = { noSemanticValidation: true, noSyntaxValidation: true };
              monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions(off);
              if (preview) monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions(off);
            }}
            options={{
              readOnly: file === 'solution',
              minimap: { enabled: false },
              fontSize: window.matchMedia('(min-width: 120rem)').matches ? 17 : 13,
              fontFamily: "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace",
              padding: { top: 14, bottom: 14 },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 2,
              wordWrap: 'on',
            }}
          />
        </div>

        <div className="flex min-w-0 flex-col border-t border-border lg:min-h-0 lg:border-l lg:border-t-0">
          {preview && (
            <Pane title="Preview" className="min-h-56 flex-[3]">
              {result ? (
                <PreviewBoundary key={result.run}>
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}><div className="preview-surface"><result.Component /></div></motion.div>
                </PreviewBoundary>
              ) : (
                <PaneHint>Run your code to see the component here.</PaneHint>
              )}
            </Pane>
          )}
          <Pane title="Console" className={cn('min-h-40', preview ? 'flex-[2] border-t border-border' : 'flex-1')}>
            {lines?.length ? (
              <pre className="whitespace-pre-wrap break-words px-4 py-3 font-mono text-[13px] leading-relaxed 3xl:text-base">
                {lines.map((l, i) => <div key={i} style={{ '--i': i } as CSSProperties} className={cn('rise', l.error && 'text-danger')}>{l.text}</div>)}
              </pre>
            ) : (
              <PaneHint>{lines && !running ? 'Finished. Nothing was logged.' : 'console.log output appears here.'}</PaneHint>
            )}
          </Pane>
        </div>
      </div>
    </div>
  );
};

const FileTab = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) => (
  <button
    type="button"
    aria-pressed={active}
    onClick={onClick}
    className={cn(
      'relative isolate h-8 rounded-lg px-3 text-[13px] font-medium transition-colors',
      active ? 'text-fg' : 'text-fg-muted hover:text-fg'
    )}
  >
    {active && <motion.span layoutId="editor-tab" transition={spring} className="absolute inset-0 -z-10 rounded-lg bg-surface-3" />}
    {children}
  </button>
);

const Pane = ({ title, className, children }: { title: string; className?: string; children: ReactNode }) => (
  <section aria-label={title} className={cn('flex min-w-0 flex-col', className)}>
    <h3 className="border-b border-border px-4 py-2 font-sans text-xs font-medium tracking-normal text-fg-muted">{title}</h3>
    <div className="flex-1 overflow-auto lg:min-h-0">{children}</div>
  </section>
);

const PaneHint = ({ children }: { children: ReactNode }) => (
  <p className="px-4 py-3 text-sm text-fg-subtle">{children}</p>
);

/** Keeps an error in the learner's component from taking down the page. */
class PreviewBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return <p role="alert" className="px-4 py-3 font-mono text-[13px] text-danger">{error.name}: {error.message}</p>;
  }
}

export default CodeCompiler;
