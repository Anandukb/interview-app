import type { ReactNode } from 'react';
import { Atom, BookOpenText, Braces, CodeXml, FileCode2, HelpCircle, Paintbrush, Server, Smartphone, SquareTerminal, Type } from 'lucide-react';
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

const FORMAT_ICONS: Partial<Record<QuestionKind, ReactNode>> = {
  theory: <BookOpenText size={18} />,
  'output-prediction': <SquareTerminal size={18} />,
  practical: <CodeXml size={18} />,
};

export const formatIcon = (kind: QuestionKind): ReactNode => FORMAT_ICONS[kind];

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
