import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { FORMATS, trackIcon } from '../lib/tracks';
import { shared } from '../lib/viewTransition';
import { TransitionLink } from './TransitionLink';

export interface TrackSummary {
  key: string;
  name: string;
  total: number;
  done: number;
  /** Questions per format, in FORMATS order. */
  counts: number[];
}

/** A taste of each track. */
const LINES: Record<string, string> = {
  react: 'useEffect(() => sync(id), [id])',
  js: 'await Promise.all(requests)',
  node: "app.get('/users', listUsers)",
  'react-native': '<FlatList data={people} />',
  html: '<label for="email">Email</label>',
  ts: 'type Keys = keyof typeof user',
  css: 'grid-template-columns: 1fr 2fr',
};

/** Every track with its formats one click away. */
export const TrackList = ({ tracks }: { tracks: TrackSummary[] }) => (
  <ul className="divide-y divide-border overflow-hidden rounded-3xl border border-border bg-surface">
    {tracks.map((t, i) => (
      <li
        key={t.key}
        style={{ '--i': i } as CSSProperties}
        className="rise group relative flex flex-col gap-4 px-5 py-5 transition-colors hover:bg-surface-2 sm:px-7 lg:flex-row lg:items-center lg:gap-6"
      >
        <TransitionLink to={`/${t.key}`} className="flex items-center gap-4 after:absolute after:inset-0 lg:w-64 lg:shrink-0">
          <span
            className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand transition-colors group-hover:bg-brand group-hover:text-brand-fg [&>svg]:h-6 [&>svg]:w-6"
            style={shared(`track-${t.key}`)}
          >
            {trackIcon(t.key)}
          </span>
          <span className="min-w-0">
            <span className="block text-xl font-bold">{t.name}</span>
            <span className="block text-sm text-fg-muted">
              {t.done > 0 ? `${t.done} of ${t.total} finished` : `${t.total} questions`}
            </span>
          </span>
        </TransitionLink>

        <code aria-hidden className="hidden min-w-0 flex-1 truncate font-mono text-[13px] text-fg-subtle [font-variant-ligatures:none] xl:block">
          <span className="retype inline-block">{LINES[t.key]}</span>
        </code>

        <div className="relative z-10 flex flex-wrap gap-2 lg:ml-auto">
          {FORMATS.map((f, k) => t.counts[k] > 0 && (
            <TransitionLink
              key={f.kind}
              to={`/${t.key}/${f.path}`}
              aria-label={`${t.name} ${f.name}, ${t.counts[k]} questions`}
              className="flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-2.5 text-sm sm:gap-2 sm:px-3 font-medium transition-[border-color,color,background-color,scale] hover:border-brand hover:bg-brand-soft active:scale-95"
            >
              {f.kind === 'output-prediction' ? 'Output' : f.name}
              <span className="tabular-nums text-fg-muted">{t.counts[k]}</span>
            </TransitionLink>
          ))}
        </div>
        <ArrowRight aria-hidden size={18} className="absolute right-6 top-9 text-fg-subtle transition-transform group-hover:translate-x-1 lg:static" />
      </li>
    ))}
  </ul>
);
