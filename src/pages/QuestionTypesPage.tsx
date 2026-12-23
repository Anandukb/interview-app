import { Link, useParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { fetchQuestionIndex } from '../lib/publicQuestions';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';
import { usePlatforms } from '../lib/useTrackName';
import { FORMATS } from '../lib/tracks';
import { PageShell } from '../components/PageShell';
import { PageNav } from '../components/PageNav';
import { TrackHeader, ProgressSummary, LoadError, ListSkeleton } from '../components/TrackHeader';
import { EmptyState } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';

const QuestionTypesPage = () => {
  const { platform: key = '' } = useParams<{ platform: string }>();
  const { data: platforms, error: platformsError } = usePlatforms();
  const index = useAsync('index', fetchQuestionIndex);

  const track = platforms.find((p) => p.key?.toLowerCase().trim() === key.toLowerCase());
  const name = track?.Name ?? key;
  usePageTitle(track?.Name);

  const error = platformsError ?? index.error;
  const formats = FORMATS.map((f) => ({
    ...f,
    ids: (index.data ?? []).filter((q) => q.platformId === String(track?.id) && q.kind === f.kind).map((q) => q.id),
  })).filter((f) => f.ids.length > 0);

  if (platforms.length > 0 && !track) {
    return (
      <PageShell nav={<PageNav />}>
        <EmptyState
          title="There is no track here"
          description={`"${key}" isn't one of the available tracks.`}
          action={<Link to="/"><Button variant="secondary" tabIndex={-1}>See all tracks</Button></Link>}
        />
      </PageShell>
    );
  }

  return (
    <PageShell nav={<PageNav crumbs={[{ label: name }]} />}>
      <TrackHeader title={name} description="Pick a format. Your progress is saved in this browser." />

      {error ? (
        <LoadError message={error} />
      ) : index.loading || !track ? (
        <ListSkeleton rows={3} />
      ) : formats.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface">
          <EmptyState title="No questions yet" description={`Nothing has been published for ${name}.`} />
        </div>
      ) : (
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
          {formats.map((f) => (
            <Link
              key={f.kind}
              to={`/${key}/${f.path}`}
              className="group flex flex-col gap-4 px-5 py-6 transition-colors hover:bg-surface-2 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <h2 className="text-xl font-bold group-hover:text-brand">{f.name}</h2>
                <p className="mt-1 max-w-[52ch] text-sm text-fg-muted">{f.desc}</p>
              </div>
              <ProgressSummary ids={f.ids} verb={f.kind === 'theory' ? 'learned' : 'solved'} />
              <ArrowRight size={18} className="hidden shrink-0 text-fg-subtle group-hover:text-brand sm:block" />
            </Link>
          ))}
        </div>
      )}
    </PageShell>
  );
};

export default QuestionTypesPage;
