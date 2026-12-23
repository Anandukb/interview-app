import Prism from 'prismjs';

const ALIASES: Record<string, string> = {
  js: 'jsx', javascript: 'jsx', ts: 'tsx', typescript: 'tsx', html: 'markup', sh: 'bash', shell: 'bash',
};

/** Prism's grammar for a fence language or platform key. Falls back to JSX. */
export const grammarFor = (language: string) => {
  const name = ALIASES[language.toLowerCase()] ?? language.toLowerCase();
  return { name, grammar: Prism.languages[name] ?? Prism.languages.jsx };
};

export interface Segment {
  text: string;
  className?: string;
}

/** Token types that have a colour in index.css. */
const COLOURED = new Set([
  'comment', 'keyword', 'boolean', 'string', 'template-string', 'attr-value', 'number', 'regex', 'function',
  'class-name', 'tag', 'selector', 'punctuation', 'operator', 'attr-name', 'property', 'plain-text', 'interpolation',
]);

/** Highlighted code as flat lines, for animating it by line or character. */
export const highlightLines = (code: string, language: string): Segment[][] => {
  const { grammar } = grammarFor(language);
  const lines: Segment[][] = [[]];

  const walk = (node: string | Prism.Token | Prism.TokenStream, type?: string) => {
    if (Array.isArray(node)) {
      node.forEach((child) => walk(child, type));
    } else if (typeof node === 'string') {
      node.split('\n').forEach((text, i) => {
        if (i > 0) lines.push([]);
        if (text) lines[lines.length - 1].push({ text, className: type && `token ${type}` });
      });
    } else {
      walk(node.content, COLOURED.has(node.type) ? node.type : type);
    }
  };

  walk(Prism.tokenize(code, grammar));
  return lines;
};
