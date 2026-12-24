import type { CSSProperties, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle } from 'lucide-react';
import { EASE_OUT } from '../lib/motion';
import { useDone } from '../lib/progress';
import { shared } from '../lib/viewTransition';

interface TrackHeaderProps {
  title: string;
  /** Last words of the title, in the brand colour. */
  accent?: string;
  description: string;
  icon?: ReactNode;
  /** Shares the icon with the previous page, so it travels here from the link. */
  iconName?: string;
  /** Sits under the description, e.g. a progress bar. */
  children?: ReactNode;
}

/** Full-width opening band. Pass it to PageShell's `hero`. */
export const TrackHeader = ({ title, accent, description, icon, iconName, children }: TrackHeaderProps) => (
  <section className="bg-brand-soft dark:bg-bg-deep">
    <header className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:gap-8 sm:px-6 sm:py-16 3xl:max-w-[88rem] 3xl:gap-10 3xl:py-24">
      {icon && (
        <span
          className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-brand text-brand-fg sm:h-28 sm:w-28 sm:rounded-3xl 3xl:h-36 3xl:w-36 [&>svg]:h-1/2 [&>svg]:w-1/2 [&>svg]:stroke-[1.5]"
          style={iconName ? shared(iconName) : undefined}
        >
          {icon}
        </span>
      )}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE_OUT }} className="min-w-0">
        <h1 className="text-4xl font-extrabold leading-[1.02] tracking-[-0.04em] sm:text-6xl 3xl:text-8xl">
          {title}
          {accent && <span className="text-brand"> {accent}</span>}
        </h1>
        <p className="mt-4 max-w-2xl text-base text-fg-muted sm:text-lg 3xl:max-w-4xl 3xl:text-2xl">{description}</p>
        {children && <div className="mt-6 3xl:mt-8 3xl:text-lg">{children}</div>}
      </motion.div>
    </header>
  </section>
);

/** "12 of 79 learned" with a thin bar. */
export const ProgressSummary = ({ ids, verb }: { ids: string[]; verb: string }) => {
  const done = useDone();
  const count = ids.filter((id) => done.has(id)).length;
  return (
    <div className="flex items-center gap-3 text-sm text-fg-muted 3xl:text-lg">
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
