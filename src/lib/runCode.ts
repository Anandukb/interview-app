// Compiles and runs learner code in the page. Shared by the coding editor.
import * as React from 'react';
import * as ReactDOM from 'react-dom';

interface BabelStandalone {
  transform: (code: string, options: { presets: string[]; filename: string }) => { code?: string | null };
}

// Pinned: an unversioned URL could change behaviour without a deploy.
const BABEL_URL = 'https://unpkg.com/@babel/standalone@7.26.4/babel.min.js';
let babelPromise: Promise<BabelStandalone> | null = null;

/**
 * Evaluated with its own `module` rather than through a <script> tag: Monaco
 * installs a global AMD `define`, which Babel's bundle would register with
 * instead of setting `window.Babel`.
 */
const downloadBabel = async (): Promise<BabelStandalone> => {
  const response = await fetch(BABEL_URL).catch(() => null);
  if (!response?.ok) {
    throw new Error("Couldn't download the compiler. Check your connection and run again.");
  }
  const module = { exports: {} };
  new Function('module', 'exports', 'define', await response.text())(module, module.exports, undefined);
  return module.exports as BabelStandalone;
};

export const loadBabel = (): Promise<BabelStandalone> => {
  babelPromise ??= downloadBabel().catch((err) => {
    babelPromise = null; // allow another attempt
    throw err;
  });
  return babelPromise;
};

export const formatValue = (value: unknown): string => {
  if (typeof value === 'string') return value;
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (value instanceof Map) return `Map(${value.size}) ${formatValue([...value])}`;
  if (value instanceof Set) return `Set(${value.size}) ${formatValue([...value])}`;
  if (typeof value === 'function') return `[Function: ${value.name || 'anonymous'}]`;
  if (typeof value !== 'object' || value === null) return Object.is(value, -0) ? '-0' : String(value);
  try {
    return JSON.stringify(value, (_key, v: unknown) => {
      if (v === undefined) return 'undefined';
      if (typeof v === 'bigint') return `${v}n`;
      return typeof v === 'function' ? formatValue(v) : v;
    });
  } catch {
    return String(value); // circular structure
  }
};

const isComponent = (v: unknown): v is React.ComponentType =>
  typeof v === 'function' || (typeof v === 'object' && v !== null && '$$typeof' in v);

/** `export default`, else `App`, else the last capitalised function or const. */
const findComponent = (source: string, found: Record<string, unknown>, exported: unknown) => {
  if (isComponent(exported)) return exported;
  if (isComponent(found.App)) return found.App;
  const names = componentNames(source);
  for (let i = names.length - 1; i >= 0; i--) {
    const value = found[names[i]];
    if (isComponent(value)) return value;
  }
  return null;
};

const componentNames = (source: string) => [
  ...new Set([...source.matchAll(/^(?:export\s+(?:default\s+)?)?(?:function|const|let|class)\s+([A-Z]\w*)/gm)].map((m) => m[1])),
];

interface RunOptions {
  source: string;
  typescript: boolean;
  /** Look for a React component to render. */
  preview: boolean;
  /** Also called after `runCode` returns, for logs from timers and promises. */
  onLog: (line: string) => void;
}

export const runCode = async ({ source, typescript, preview, onLog }: RunOptions): Promise<React.ComponentType | null> => {
  const babel = await loadBabel();
  const { code } = babel.transform(source, {
    presets: typescript ? ['env', 'react', 'typescript'] : ['env', 'react'],
    filename: typescript ? 'index.tsx' : 'index.jsx',
  });

  const log = (...args: unknown[]) => onLog(args.map(formatValue).join(' '));
  const fakeConsole = { ...console, log, info: log, debug: log, warn: log, error: log, table: log };
  const require = (name: string) => {
    if (name === 'react') return React;
    if (name === 'react-dom') return ReactDOM;
    throw new Error(`"${name}" isn't available here. Only react and react-dom can be imported.`);
  };

  const exports: { default?: unknown } = {};
  const names = preview ? componentNames(source) : [];
  // `typeof` guards names that only exist inside another scope or as types.
  const collect = names.map((n) => `${n}: typeof ${n} === "undefined" ? undefined : ${n}`).join(', ');
  // The leading newline matters: the source may end with a line comment.
  const body = `${code ?? ''}\n;return { ${collect} };`;

  const found = new Function('React', 'require', 'exports', 'console', body)(
    React, require, exports, fakeConsole
  ) as Record<string, unknown>;

  return preview ? findComponent(source, found, exports.default) : null;
};
