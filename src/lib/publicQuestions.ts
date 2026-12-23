// Public, read-only question fetching for the platform pages (theory /
// output-prediction / practical). Resolves platform key + question kind to
// the matching Supabase rows, reusing the same mapper the admin CRUD uses.
import { supabase } from './supabase';
import { detectQuestionKind, type QuestionKind } from './questionKind';
import { QUESTIONS_TABLE, rowToQuestion, type QuestionRow } from './questions';
import type { AdminQuestion } from '../admin/types';

interface QuestionTypeRow {
  id: number | string;
  name: string;
}

// "Questions Types" barely ever changes — fetch once per session and reuse.
let questionTypesPromise: Promise<QuestionTypeRow[]> | null = null;

const getQuestionTypes = (): Promise<QuestionTypeRow[]> => {
  if (!questionTypesPromise) {
    questionTypesPromise = (async () => {
      const { data, error } = await supabase.from('Questions Types').select('*');
      if (error) {
        questionTypesPromise = null;
        throw new Error(error.message);
      }
      return (data ?? []) as QuestionTypeRow[];
    })();
  }
  return questionTypesPromise;
};

const platformIdByKey = new Map<string, Promise<string | null>>();

const getPlatformId = (platformKey: string): Promise<string | null> => {
  const key = platformKey.toLowerCase().trim();
  if (!platformIdByKey.has(key)) {
    platformIdByKey.set(
      key,
      (async () => {
        const { data, error } = await supabase
          .from('Platforms')
          .select('id')
          .ilike('key', key)
          .maybeSingle();
        if (error) {
          platformIdByKey.delete(key);
          throw new Error(error.message);
        }
        return data ? String((data as { id: number | string }).id) : null;
      })()
    );
  }
  return platformIdByKey.get(key)!;
};

/** Fetch every question of a given kind for a given platform, mapped to AdminQuestion. */
export const fetchQuestionsFor = async (
  platformKey: string,
  kind: QuestionKind
): Promise<AdminQuestion[]> => {
  const [types, platformId] = await Promise.all([getQuestionTypes(), getPlatformId(platformKey)]);
  const type = types.find((t) => detectQuestionKind(t.name) === kind);
  if (!platformId || !type) return [];

  const { data, error } = await supabase
    .from(QUESTIONS_TABLE)
    .select('*')
    .eq('platform_id', platformId)
    .eq('question_type_id', type.id)
    .order('id', { ascending: true });

  if (error) throw new Error(error.message);
  return (data as QuestionRow[]).map(rowToQuestion);
};

// ── Question index ───────────────────────────────────────────────────────────
// One light query (no answers or code) that powers the counts on the landing
// and format pages, and picks the question of the day.

export interface QuestionIndexEntry {
  id: string;
  platformId: string;
  kind: QuestionKind;
  /** Output prediction with a single correct option, so it can be answered in one click. */
  oneClick: boolean;
}

const PAGE_SIZE = 1000; // PostgREST's default row cap
let indexPromise: Promise<QuestionIndexEntry[]> | null = null;

const loadIndex = async (): Promise<QuestionIndexEntry[]> => {
  const types = await getQuestionTypes();
  const kindById = new Map(types.map((t) => [String(t.id), detectQuestionKind(t.name)]));
  const entries: QuestionIndexEntry[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from(QUESTIONS_TABLE)
      .select('id, platform_id, question_type_id, expected_output')
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);

    for (const row of data as Pick<QuestionRow, 'id' | 'platform_id' | 'question_type_id' | 'expected_output'>[]) {
      const kind = kindById.get(String(row.question_type_id)) ?? 'unknown';
      const expected = (row.expected_output ?? '').trim();
      entries.push({
        id: String(row.id),
        platformId: String(row.platform_id),
        kind,
        oneClick: kind === 'output-prediction' && expected !== '' && !expected.includes('\n'),
      });
    }
    if (data.length < PAGE_SIZE) return entries;
  }
};

export const fetchQuestionIndex = (): Promise<QuestionIndexEntry[]> => {
  indexPromise ??= loadIndex().catch((err) => {
    indexPromise = null; // let the next visit retry
    throw err;
  });
  return indexPromise;
};

/** Everyone sees the same question on the same (local) date. */
export const fetchQuestionOfTheDay = async (): Promise<AdminQuestion | null> => {
  const pool = (await fetchQuestionIndex()).filter((q) => q.oneClick);
  if (pool.length === 0) return null;
  const now = new Date();
  const day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000);
  // Step by a prime so consecutive days don't walk through one topic in order.
  const { id } = pool[(day * 37) % pool.length];

  const { data, error } = await supabase.from(QUESTIONS_TABLE).select('*').eq('id', id).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? rowToQuestion(data as QuestionRow) : null;
};
