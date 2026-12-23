import type { Segment } from '../lib/highlight';

interface CodeLineProps {
  segments: Segment[];
  /** Characters shown so far. The rest keeps its space, so nothing moves. */
  shown?: number;
  caret?: boolean;
}

export const CodeLine = ({ segments, shown = Infinity, caret }: CodeLineProps) => {
  const ends = segments.map((_, i) => segments.slice(0, i + 1).reduce((n, s) => n + s.text.length, 0));
  const caretAt = caret ? ends.findIndex((end) => shown <= end) : -1;

  return (
    <>
      {segments.map(({ text, className }, i) => {
        const visible = Math.max(0, Math.min(text.length, shown - (ends[i] - text.length)));
        return (
          <span key={i} className={className}>
            {text.slice(0, visible)}
            {caretAt === i && <span className="caret" />}
            {visible < text.length && <span className="opacity-0">{text.slice(visible)}</span>}
          </span>
        );
      })}
      {caret && caretAt === -1 && <span className="caret" />}
      {segments.length === 0 && '\u200b'}
    </>
  );
};
