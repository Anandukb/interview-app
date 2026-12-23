import { AlertCircle } from 'lucide-react';
import { useDone } from '../lib/progress';

export const TrackHeader = ({ title, description }: { title: string; description: string }) => (
  <header className="mb-8 max-w-2xl">
    <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
    <p className="mt-3 text-base text-fg-muted">{description}</p>
  </header>
);

/** "12 of 79 learned" with a thin bar. */
export const ProgressSummary = ({ ids, verb }: { ids: string[]; verb: string }) => {
  const done = useDone();
  const count = ids.filter((id) => done.has(id)).length;
  return (
    <div className="flex items-center gap-3 text-sm text-fg-muted">
      <div className="h-1.5 w-28 overflow-hidden rounded-full bg-surface-3" aria-hidden>
        <div
          className="h-full bg-success transition-[width] duration-300"
          style={{ width: `${ids.length ? (count / ids.length) * 100 : 0}%` }}
        />
      </div>
      <span className="min-w-28 tabular-nums">{count} of {ids.length} {verb}</span>
    </div>
  );
};

export const LoadError = ({ message }: { message: string }) => (
  <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger/8 px-4 py-3 text-sm text-danger">
    <AlertCircle size={16} className="mt-0.5 shrink-0" />
    <span>
      Couldn't load the questions ({message}).{' '}
      <button className="font-semibold underline underline-offset-2" onClick={() => window.location.reload()}>
        Reload the page
      </button>
    </span>
  </div>
);

export const ListSkeleton = ({ rows = 8 }: { rows?: number }) => (
  <div aria-busy="true" aria-label="Loading questions" className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="px-4 py-3.5">
        <div className="skeleton h-5 rounded" style={{ width: `${45 + ((i * 17) % 40)}%` }} />
      </div>
    ))}
  </div>
);
