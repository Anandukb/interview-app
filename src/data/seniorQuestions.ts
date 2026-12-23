// Parser for the senior_*.md and chat_*.md question files. Each question starts with
//   === kind | platform key | difficulty | comma,separated,tags
//   # Title
// followed by `@@ section` blocks. Theory questions have no sections: the
// whole body is the answer.
import theoryMd from './senior_theory.md?raw';
import outputMd from './senior_output.md?raw';
import practicalMd from './senior_practical.md?raw';
import chatTheoryMd from './chat_theory.md?raw';
import chatOutputMd from './chat_output.md?raw';
import chatPracticalMd from './chat_practical.md?raw';
import type { Difficulty } from '../admin/types';

export interface SeniorQuestion {
  kind: 'theory' | 'output' | 'practical';
  platformKey: string;
  difficulty: Difficulty;
  tags: string;
  title: string;
  /** Section name → trimmed text. Theory answers live under `answer`. */
  sections: Record<string, string>;
}

const parse = (md: string): SeniorQuestion[] =>
  md
    .split(/^=== /m)
    .filter((block) => block.trim())
    .map((block) => {
      const [meta, titleLine, ...bodyLines] = block.split('\n');
      const [kind, platformKey, difficulty, tags] = meta.split('|').map((s) => s.trim());
      const [lead, ...parts] = bodyLines.join('\n').split(/^@@ /m);

      const sections: Record<string, string> = {};
      if (lead.trim()) sections.answer = lead.trim();
      for (const part of parts) {
        const newline = part.indexOf('\n');
        sections[part.slice(0, newline).trim()] = part.slice(newline + 1).trim();
      }

      return {
        kind: kind as SeniorQuestion['kind'],
        platformKey,
        difficulty: difficulty as Difficulty,
        tags,
        title: titleLine.replace(/^#\s*/, '').trim(),
        sections,
      };
    });

export const seniorQuestions: SeniorQuestion[] = [theoryMd, outputMd, practicalMd].flatMap(parse);

/** Topics from the posts shared in the group chat. */
export const chatQuestions: SeniorQuestion[] = [chatTheoryMd, chatOutputMd, chatPracticalMd].flatMap(parse);
