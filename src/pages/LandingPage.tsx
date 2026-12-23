import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { fetchQuestionIndex, fetchQuestionOfTheDay } from '../lib/publicQuestions';
import { useAsync } from '../lib/useAsync';
import { useDone } from '../lib/progress';
import { usePageTitle } from '../lib/usePageTitle';
import { usePlatforms } from '../lib/useTrackName';
import { FORMATS, trackIcon } from '../lib/tracks';
import { PageShell } from '../components/PageShell';
import { PageNav } from '../components/PageNav';
import { LoadError, ListSkeleton } from '../components/TrackHeader';
import { OutputChallenge } from '../components/OutputChallenge';

const LandingPage = () => {
  const { data: platforms, loading, error } = usePlatforms();
  const index = useAsync('index', fetchQuestionIndex);
  const daily = useAsync('daily', fetchQuestionOfTheDay);
  const done = useDone();
  usePageTitle();

  const questions = index.data ?? [];
  const dailyTrack = platforms.find((p) => String(p.id) === daily.data?.platformId);

  return (
    <PageShell
      nav={
        <PageNav
          actions={
            <Link to="/admin/login" className="px-2 text-sm text-fg-muted transition-colors hover:text-fg">
              Admin
            </Link>
          }
        />
      }
      className="max-w-6xl"
    >
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
        <section className="lg:pt-6">
          <h1 className="text-4xl font-extrabold leading-[1.05] sm:text-5xl">
            Practise the questions frontend interviews ask
          </h1>
          <p className="mt-5 max-w-[46ch] text-lg text-fg-muted">
            {questions.length > 0
              ? `${questions.length} questions across ${platforms.length} tracks. `
              : ''}
            Explain the theory, predict the output, then write the code.
          </p>
          {questions.length > 0 && (
            <p className="mt-3 text-sm text-fg-subtle">
              {done.size > 0
                ? `You have finished ${questions.filter((q) => done.has(q.id)).length} so far.`
                : 'Free, with no account needed.'}
            </p>
          )}
        </section>

        {/* Question of the day, straight from the question bank */}
        <section aria-label="Question of the day" className="min-w-0">
          <div className="mb-3 flex items-baseline justify-between gap-4">
            <h2 className="text-base font-semibold">Question of the day</h2>
            {dailyTrack && (
              <Link
                to={`/${dailyTrack.key}/output-prediction`}
                className="text-sm text-brand underline-offset-4 hover:underline"
              >
                More {dailyTrack.Name}
              </Link>
            )}
          </div>
          {daily.data ? (
            <OutputChallenge key={daily.data.id} question={daily.data} language={dailyTrack?.key} stacked />
          ) : daily.loading ? (
            <div className="skeleton h-80 rounded-2xl" />
          ) : (
            <p className="rounded-2xl border border-border bg-surface px-4 py-6 text-sm text-fg-muted">
              Today's question couldn't be loaded. The tracks below still work.
            </p>
          )}
        </section>
      </div>

      <section aria-labelledby="tracks" className="mt-16">
        <h2 id="tracks" className="mb-4 text-2xl font-bold">Tracks</h2>
        {error ? (
          <LoadError message={error} />
        ) : platforms.length === 0 && loading ? (
          <ListSkeleton rows={7} />
        ) : (
          <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {platforms.map((p) => {
              const own = questions.filter((q) => q.platformId === String(p.id));
              return (
                <Link
                  key={p.id}
                  to={`/${p.key}`}
                  className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-surface-2 sm:px-5"
                >
                  <span className="text-fg-subtle group-hover:text-brand">{trackIcon(p.key)}</span>
                  <span className="min-w-0 flex-1 text-base font-semibold sm:w-44 sm:flex-none">{p.Name}</span>
                  <span className="hidden flex-1 gap-6 text-sm text-fg-muted sm:flex">
                    {FORMATS.map((f) => {
                      const n = own.filter((q) => q.kind === f.kind).length;
                      return (
                        <span key={f.kind} className="w-24 tabular-nums">{n > 0 && `${n} ${f.short}`}</span>
                      );
                    })}
                  </span>
                  <span className="text-sm tabular-nums text-fg-muted sm:hidden">{own.length || ''}</span>
                  <ArrowRight size={16} className="shrink-0 text-fg-subtle group-hover:text-brand" />
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </PageShell>
  );
};

export default LandingPage;
