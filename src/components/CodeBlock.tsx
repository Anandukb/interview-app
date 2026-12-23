import { useMemo } from 'react';
import Prism from 'prismjs';
import { cn } from '../lib/cn';

const ALIASES: Record<string, string> = {
  js: 'jsx', javascript: 'jsx', ts: 'tsx', typescript: 'tsx', html: 'markup', sh: 'bash', shell: 'bash',
};

interface CodeBlockProps {
  code: string;
  /** Language name from the fence, or a platform key. Defaults to JSX. */
  language?: string;
  className?: string;
}

export const CodeBlock = ({ code, language = 'jsx', className }: CodeBlockProps) => {
  const html = useMemo(() => {
    const name = ALIASES[language.toLowerCase()] ?? language.toLowerCase();
    const grammar = Prism.languages[name] ?? Prism.languages.jsx;
    return Prism.highlight(code, grammar, name); // Prism escapes the source
  }, [code, language]);

  return (
    <pre className={cn('code-block', className)} tabIndex={0}>
      <code dangerouslySetInnerHTML={{ __html: html }} />
    </pre>
  );
};
