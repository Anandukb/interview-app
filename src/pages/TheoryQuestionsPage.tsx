import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Check, ChevronDown, Search } from 'lucide-react';
import { fetchQuestionsFor } from '../lib/publicQuestions';
import { renderFormattedAnswer, renderInlineFormatting } from '../lib/markdown';
import { setDone, useDone } from '../lib/progress';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';
import { useTrackName } from '../lib/useTrackName';
import { FORMATS } from '../lib/tracks';
import { cn } from '../lib/cn';
import { PageShell } from '../components/PageShell';
import { PageNav } from '../components/PageNav';
import { TrackHeader, ProgressSummary, LoadError, ListSkeleton } from '../components/TrackHeader';
import { DifficultyLabel, QuestionNumber } from '../components/QuestionCard';
import { DifficultyFilter, type DifficultyChoice } from '../components/ui/DifficultyFilter';
import { SearchInput } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/PageHeader';

const FORMAT = FORMATS.find((f) => f.kind === 'theory')!;

const TheoryQuestionsPage = () => {
  const { platform = 'js' } = useParams<{ platform: string }>();
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(new Set());
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyChoice>('all');
  const [hideLearned, setHideLearned] = useState(false);
  const done = useDone();
  const trackName = useTrackName(platform);
  usePageTitle(`${trackName} theory`);

  const { data, loading, error } = useAsync(`${platform}|theory`, () => fetchQuestionsFor(platform, 'theory'));
  const questions = useMemo(
    () => (data ?? []).map((q, i) => ({ ...q, number: i + 1, text: q.questions || q.title })),
    [data]
  );

  const term = search.trim().toLowerCase();
  const visible = questions.filter(
    (q) =>
      (difficulty === 'all' || q.difficulty === difficulty) &&
      (!hideLearned || !done.has(q.id) || openIds.has(q.id)) &&
      (!term || q.text.toLowerCase().includes(term) || q.answer.toLowerCase().includes(term))
  );

  const setOpen = (id: string, open: boolean) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });

  const clearFilters = () => {
    setSearch('');
    setDifficulty('all');
    setHideLearned(false);
  };

  return (
    <PageShell nav={<PageNav crumbs={[{ label: trackName, to: `/${platform}` }, { label: FORMAT.name }]} />}>
      <TrackHeader title={`${trackName} theory`} description={FORMAT.desc} />

      {error ? (
        <LoadError message={error} />
      ) : loading ? (
        <ListSkeleton />
      ) : questions.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface">
          <EmptyState title="No questions yet" description={`No theory questions have been published for ${trackName}.`} />
        </div>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="min-w-56 flex-1">
              <SearchInput
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search questions and answers"
                aria-label="Search questions and answers"
                icon={<Search size={16} />}
              />
            </div>
            <DifficultyFilter value={difficulty} onChange={setDifficulty} difficulties={questions.map((q) => q.difficulty)} />
          </div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <ProgressSummary ids={questions.map((q) => q.id)} verb="learned" />
            <label className="flex cursor-pointer items-center gap-2 text-sm text-fg-muted">
              <input
                type="checkbox"
                checked={hideLearned}
                onChange={(e) => setHideLearned(e.target.checked)}
                className="h-4 w-4 accent-brand"
              />
              Hide learned
            </label>
          </div>

          {visible.length === 0 ? (
            <div className="rounded-2xl border border-border bg-surface">
              <EmptyState
                title="No matching questions"
                description={hideLearned && !term ? 'You have learned everything in this list.' : 'Try a shorter search or another difficulty.'}
                action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>}
              />
            </div>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
              {visible.map((q) => {
                const open = openIds.has(q.id);
                const learned = done.has(q.id);
                return (
                  <article key={q.id}>
                    <h2 className="font-sans tracking-normal">
                      <button
                        type="button"
                        onClick={() => setOpen(q.id, !open)}
                        aria-expanded={open}
                        aria-controls={`answer-${q.id}`}
                        className="flex w-full items-start gap-3 px-3 py-3.5 text-left transition-colors hover:bg-surface-2 sm:px-4"
                      >
                        <QuestionNumber n={q.number} done={learned} />
                        <span className="min-w-0 flex-1 text-[15px] font-semibold leading-6">
                          {renderInlineFormatting(q.text)}
                        </span>
                        <DifficultyLabel value={q.difficulty} className="hidden shrink-0 leading-6 sm:block" />
                        <ChevronDown
                          size={16}
                          className={cn('mt-1 shrink-0 text-fg-subtle transition-transform', open && 'rotate-180')}
                        />
                      </button>
                    </h2>
                    {open && (
                      <div id={`answer-${q.id}`} className="px-4 pb-5 sm:pl-14 sm:pr-10">
                        <div className="max-w-[70ch] text-[15px]">{renderFormattedAnswer(q.answer)}</div>
                        <Button
                          variant={learned ? 'ghost' : 'secondary'}
                          size="sm"
                          className="mt-3"
                          aria-pressed={learned}
                          leftIcon={<Check size={14} />}
                          onClick={() => setDone(q.id, !learned)}
                        >
                          {learned ? 'Learned (undo)' : 'Mark as learned'}
                        </Button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </PageShell>
  );
};

export default TheoryQuestionsPage;
