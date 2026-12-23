import React from 'react';
import { CodeBlock } from '../components/CodeBlock';
import { cn } from './cn';

export const renderInlineFormatting = (text: string) => {
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="text-fg font-semibold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={index} className="px-1 py-px rounded-sm bg-surface-3 text-fg text-[0.88em] font-mono break-words">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
};

const TABLE_DIVIDER = /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?$/;

/** Splits a table row into cells, ignoring pipes inside `code`. */
const splitRow = (row: string) => {
  const cells = [''];
  let inCode = false;
  for (const char of row.trim().replace(/^\|/, '').replace(/\|$/, '')) {
    if (char === '`') inCode = !inCode;
    if (char === '|' && !inCode) cells.push('');
    else cells[cells.length - 1] += char;
  }
  return cells.map((cell) => cell.trim());
};

const renderTable = (rows: string[], key: React.Key) => {
  const [head, , ...body] = rows.map(splitRow);
  return (
    <div key={key} className="my-4 overflow-x-auto rounded-lg border border-border" tabIndex={0}>
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-surface-2 text-fg">
          <tr>
            {head.map((cell, i) => (
              <th key={i} scope="col" className="px-3 py-2 font-semibold">{renderInlineFormatting(cell)}</th>
            ))}
          </tr>
        </thead>
        <tbody className="text-fg-muted">
          {body.map((cells, i) => (
            <tr key={i} className="border-t border-border align-top">
              {head.map((_, j) => (
                <td key={j} className="px-3 py-2">{renderInlineFormatting(cells[j] ?? '')}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export const renderTextBlock = (blockText: string) => {
  const lines = blockText.split('\n');
  const out: React.ReactNode[] = [];
  let list: { type: 'ul' | 'ol'; start?: number; items: React.ReactNode[] } | null = null;
  let tableEnd = 0;

  const flushList = (key: string | number) => {
    if (!list) return;
    const Tag = list.type;
    out.push(
      <Tag key={key} start={list.start} className={cn('pl-5 my-3 space-y-1.5 text-fg-muted marker:text-fg-subtle', list.type === 'ul' ? 'list-disc' : 'list-decimal')}>
        {list.items}
      </Tag>
    );
    list = null;
  };

  lines.forEach((line, i) => {
    if (i < tableEnd) return; // already part of a table
    const trimmed = line.trim();
    if (!trimmed) { flushList(`x-${i}`); return; }

    if (trimmed.startsWith('|') && TABLE_DIVIDER.test(lines[i + 1]?.trim() ?? '')) {
      flushList(`x-${i}`);
      tableEnd = i;
      while (lines[tableEnd]?.trim().startsWith('|')) tableEnd++;
      out.push(renderTable(lines.slice(i, tableEnd), i));
      return;
    }

    const ulMatch = line.match(/^(\s*)[-*]\s+(.*)$/);
    if (ulMatch) {
      if (!list || list.type !== 'ul') { flushList(`x-${i}`); list = { type: 'ul', items: [] }; }
      list.items.push(<li key={i}>{renderInlineFormatting(ulMatch[2])}</li>);
      return;
    }

    const olMatch = line.match(/^\s*(\d+)\.\s+(.*)$/);
    if (olMatch) {
      if (!list || list.type !== 'ol') { flushList(`x-${i}`); list = { type: 'ol', start: Number(olMatch[1]), items: [] }; }
      list.items.push(<li key={i}>{renderInlineFormatting(olMatch[2])}</li>);
      return;
    }

    flushList(`x-${i}`);

    const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const Tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
      const sizeClass =
        level === 1 ? 'text-2xl' :
        level === 2 ? 'text-xl' :
        level === 3 ? 'text-lg' : 'text-base';
      out.push(
        <Tag key={i} className={cn('font-bold mt-4 mb-2', sizeClass)}>
          {renderInlineFormatting(headingMatch[2])}
        </Tag>
      );
      return;
    }

    out.push(
      <p key={i} className="my-3 text-fg-muted leading-relaxed">
        {renderInlineFormatting(line)}
      </p>
    );
  });

  flushList('x-final');
  return out;
};

export const renderFormattedAnswer = (text: string) => {
  const blocks = text.split(/(```[a-z]*[\s\S]*?```)/gi);
  return blocks.map((block, i) => {
    if (block.startsWith('```')) {
      const lines = block.split('\n');
      const codeContent = lines.slice(1, -1).join('\n');
      const language = lines[0].slice(3).trim() || undefined;
      return (
        <CodeBlock
          key={i}
          code={codeContent}
          language={language}
          className="my-4 rounded-lg border border-border bg-surface-2"
        />
      );
    }
    return <div key={i}>{renderTextBlock(block)}</div>;
  });
};
