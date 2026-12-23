import type { ReactNode } from 'react';
import { Atom, Braces, FileCode2, HelpCircle, Paintbrush, Server, Smartphone, Type } from 'lucide-react';
import type { QuestionKind } from './questionKind';

const ICONS: Record<string, ReactNode> = {
  js: <Braces size={18} />,
  react: <Atom size={18} />,
  'react-native': <Smartphone size={18} />,
  node: <Server size={18} />,
  ts: <Type size={18} />,
  html: <FileCode2 size={18} />,
  css: <Paintbrush size={18} />,
};

export const trackIcon = (key?: string): ReactNode =>
  ICONS[key?.toLowerCase().trim() ?? ''] ?? <HelpCircle size={18} />;

/** The three practice formats, in the order they are shown. `path` is the route segment. */
export const FORMATS: { kind: QuestionKind; path: string; name: string; short: string; desc: string }[] = [
  {
    kind: 'theory', path: 'theory', name: 'Theory', short: 'theory',
    desc: 'Read a question, answer it out loud, then compare with the written answer.',
  },
  {
    kind: 'output-prediction', path: 'output-prediction', name: 'Output prediction', short: 'output',
    desc: 'Work out what a snippet logs before you see the result and the reason.',
  },
  {
    kind: 'practical', path: 'practical', name: 'Coding', short: 'coding',
    desc: 'Build a solution in the editor, run it, and check it against ours.',
  },
];
