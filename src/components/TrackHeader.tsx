import type { CSSProperties, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import { EASE_OUT } from '../lib/motion';
import { useDone } from '../lib/progress';
import { shared } from '../lib/viewTransition';

interface TrackHeaderProps {
  title: string;
  description: string;
  icon?: ReactNode;
  /** Shares the icon with the previous page, so it travels here from the link. */
  iconName?: string;
}

export const TrackHeader = ({ title, description, icon, iconName }: TrackHeaderProps) => (
  <header className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-7">
    {icon && (
      <span
        className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-brand text-brand-fg sm:h-24 sm:w-24 sm:rounded-3xl [&>svg]:h-1/2 [&>svg]:w-1/2 [&>svg]:stroke-[1.5]"
        style={iconName ? shared(iconName) : undefined}
      >
        {icon}
      </span>
    )}
    <div className="min-w-0">
      <h1 className="text-4xl font-extrabold tracking-[-0.03em] sm:text-6xl">{title}</h1>
      <p className="mt-3 max-w-2xl text-base text-fg-muted">{description}</p>
    </div>
  </header>
);

/** "12 of 79 learned" with a thin bar. */
export const ProgressSummary = ({ ids, verb }: { ids: string[]; verb: string }) => {
  const done = useDone();
  const count = ids.filter((id) => done.has(id)).length;
  return (
    <div className="flex items-center gap-3 text-sm text-fg-muted">
      <div className="h-1.5 w-28 overflow-hidden rounded-full bg-surface-3" aria-hidden>
        <motion.div
          className="h-full rounded-full bg-success"
          initial={{ width: 0 }}
          animate={{ width: `${ids.length ? (count / ids.length) * 100 : 0}%` }}
          transition={{ duration: 0.8, ease: EASE_OUT }}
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
      <div key={i} className="rise px-4 py-3.5" style={{ '--i': i } as CSSProperties}>
        <div className="skeleton h-5 rounded" style={{ width: `${45 + ((i * 17) % 40)}%` }} />
      </div>
    ))}
  </div>
);
