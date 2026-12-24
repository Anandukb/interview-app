import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, List } from 'lucide-react';
import { fetchQuestionsFor } from '../lib/publicQuestions';
import { useAsync } from '../lib/useAsync';
import { useDone } from '../lib/progress';
import { usePageTitle } from '../lib/usePageTitle';
import { useTrackName } from '../lib/useTrackName';
import { FORMATS, formatIcon } from '../lib/tracks';
import { EASE_OUT } from '../lib/motion';
import type { AdminQuestion } from '../admin/types';
import { PageShell } from './PageShell';
import { PageNav } from './PageNav';
import { TrackHeader, ProgressSummary, LoadError, ListSkeleton } from './TrackHeader';
import QuestionCard, { DifficultyLabel } from './QuestionCard';
import { Button } from './ui/Button';
import { EmptyState } from './ui/PageHeader';
import { DifficultyFilter, type DifficultyChoice } from './ui/DifficultyFilter';

interface PracticeLayoutProps {
  kind: 'practical' | 'output-prediction';
  children: (question: AdminQuestion, goNext: () => void) => ReactNode;
}

/**
 * List → workspace flow shared by the coding and output pages. The open
 * question lives in the URL (?q=id), so Back, refresh and shared links work.
 */
export const PracticeLayout = ({ kind, children }: PracticeLayoutProps) => {
  const { platform = 'js' } = useParams<{ platform: string }>();
  const [params, setParams] = useSearchParams();
  const [difficulty, setDifficulty] = useState<DifficultyChoice>('all');
  const done = useDone();
  const trackName = useTrackName(platform);
  const format = FORMATS.find((f) => f.kind === kind)!;

  const { data, loading, error } = useAsync(`${platform}|${kind}`, () => fetchQuestionsFor(platform, kind));
  const questions = useMemo(() => data ?? [], [data]);

  const [direction, setDirection] = useState(1);
  const sidebar = useRef<HTMLElement>(null);

  const selectedIndex = questions.findIndex((q) => q.id === params.get('q'));
  const selected = questions[selectedIndex];
  const titleOf = (q: AdminQuestion) => q.title || q.questions;

  usePageTitle(selected ? titleOf(selected) : `${trackName} ${format.name.toLowerCase()}`);

  // Moving between questions replaces the entry, so Back always returns to the list.
  const open = (q: AdminQuestion, towards = questions.indexOf(q) >= selectedIndex ? 1 : -1) => {
    setDirection(towards);
    setParams({ q: q.id }, { replace: !!selected });
  };
  const step = (by: number) => open(questions[(selectedIndex + by + questions.length) % questions.length], by);

  // Keep the current question in view when moving with the arrows.
  useEffect(() => {
    const list = sidebar.current;
    const row = list?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!list || !row) return;
    const above = row.offsetTop < list.scrollTop;
    const below = row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight;
    if (above || below) list.scrollTo({ top: row.offsetTop - list.clientHeight / 2, behavior: 'smooth' });
  }, [selectedIndex]);

  const visible = questions
    .map((q, i) => ({ q, number: i + 1 }))
    .filter(({ q }) => difficulty === 'all' || q.difficulty === difficulty);

  const crumbs = [{ label: trackName, to: `/${platform}` }];

  if (selected) {
    return (
      <PageShell
        workspace
        nav={
          <PageNav
            crumbs={[...crumbs, { label: format.name, to: `/${platform}/${format.path}` }]}
          />
        }
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={selected.id}
            className="min-w-0"
            initial={{ opacity: 0, y: direction * 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, ease: EASE_OUT }}
          >
            <h1 className="text-xl font-bold sm:text-3xl 3xl:text-4xl">{titleOf(selected)}</h1>
            <p className="mt-1 flex items-center gap-3 text-xs text-fg-subtle 3xl:text-base">
              <span className="tabular-nums">Question {selectedIndex + 1} of {questions.length}</span>
              <DifficultyLabel value={selected.difficulty} />
            </p>
          </motion.div>
          </AnimatePresence>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="secondary" size="icon" className="lg:hidden" aria-label="All questions" onClick={() => setParams({})}>
              <List size={16} />
            </Button>
            <Button variant="secondary" size="icon" aria-label="Previous question" onClick={() => step(-1)}>
              <ArrowLeft size={16} />
            </Button>
            <Button variant="secondary" size="icon" aria-label="Next question" onClick={() => step(1)}>
              <ArrowRight size={16} />
            </Button>
          </div>
        </div>

        <div className="grid flex-1 gap-4 lg:min-h-0 lg:grid-cols-[17rem_minmax(0,1fr)] 3xl:grid-cols-[24rem_minmax(0,1fr)] 3xl:gap-6">
          <aside
            ref={sidebar}
            aria-label="Questions"
            className="relative hidden divide-y divide-border overflow-y-auto rounded-2xl border border-border bg-surface lg:block"
          >
            {questions.map((q, i) => (
              <QuestionCard
                key={q.id}
                number={i + 1}
                title={titleOf(q)}
                difficulty=""
                done={done.has(q.id)}
                selected={q.id === selected.id}
                onClick={() => open(q)}
              />
            ))}
          </aside>
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, x: direction * 28 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.38, ease: EASE_OUT }}
            className="flex min-w-0 flex-col lg:min-h-0"
          >
            {children(selected, () => step(1))}
          </motion.div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      nav={<PageNav crumbs={[...crumbs, { label: format.name }]} />}
      hero={
        <TrackHeader title={trackName} accent={format.name.toLowerCase()} description={format.desc} icon={formatIcon(kind)} iconName={`format-${kind}`}>
          {questions.length > 0 && <ProgressSummary ids={questions.map((q) => q.id)} verb="solved" />}
        </TrackHeader>
      }
    >

      {error ? (
        <LoadError message={error} />
      ) : loading ? (
        <ListSkeleton />
      ) : questions.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface">
          <EmptyState title="No questions yet" description={`Nothing has been published for ${trackName} in this format.`} />
        </div>
      ) : (
        <>
          <div className="mb-4">
            <DifficultyFilter value={difficulty} onChange={setDifficulty} difficulties={questions.map((q) => q.difficulty)} />
          </div>
          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {visible.map(({ q, number }, i) => (
              <div key={q.id} className="rise" style={{ '--i': i } as CSSProperties}>
              <QuestionCard
                number={number}
                title={titleOf(q)}
                difficulty={q.difficulty}
                done={done.has(q.id)}
                onClick={() => open(q)}
              />
              </div>
            ))}
          </div>
        </>
      )}
    </PageShell>
  );
};
