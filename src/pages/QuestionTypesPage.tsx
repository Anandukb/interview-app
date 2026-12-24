import { Link, useParams } from 'react-router-dom';
import { fetchQuestionIndex } from '../lib/publicQuestions';
import { useAsync } from '../lib/useAsync';
import { usePageTitle } from '../lib/usePageTitle';
import { usePlatforms } from '../lib/useTrackName';
import { cn } from '../lib/cn';
import { FORMATS, trackIcon } from '../lib/tracks';
import { PageShell } from '../components/PageShell';
import { PageNav } from '../components/PageNav';
import { TrackHeader, ProgressSummary, LoadError, ListSkeleton } from '../components/TrackHeader';
import { FormatPanel } from '../components/FormatPanel';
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
    <PageShell
      nav={<PageNav crumbs={[{ label: name }]} />}
      hero={
        <TrackHeader title={name} accent="interview" description="Pick a format. Your progress is saved in this browser." icon={trackIcon(key)} iconName={`track-${key}`}>
          {formats.length > 0 && <ProgressSummary ids={formats.flatMap((f) => f.ids)} verb="finished" />}
        </TrackHeader>
      }
    >

      {error ? (
        <LoadError message={error} />
      ) : index.loading || !track ? (
        <ListSkeleton rows={3} />
      ) : formats.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface">
          <EmptyState title="No questions yet" description={`Nothing has been published for ${name}.`} />
        </div>
      ) : (
        <div className={cn('grid gap-4', formats.length === 1 ? 'max-w-md' : 'sm:grid-cols-[repeat(auto-fit,minmax(18rem,1fr))]')}>
          {formats.map((f, i) => (
            <FormatPanel key={f.kind} format={f} to={`/${key}/${f.path}`} ids={f.ids} index={i} />
          ))}
        </div>
      )}
    </PageShell>
  );
};

export default QuestionTypesPage;
