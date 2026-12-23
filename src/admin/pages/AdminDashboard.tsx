import { useEffect, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Layers, ListChecks, HelpCircle, TrendingUp, Users, UserCheck, Inbox,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchProfiles } from '../../store/slices/profilesSlice';
import { cn } from '../../lib/cn';
import { EASE_OUT } from '../../lib/motion';
import { detectQuestionKind } from '../../lib/questionKind';
import { FORMATS } from '../../lib/tracks';
import { CountUp } from '../../components/CountUp';
import { Badge } from '../../components/ui/Badge';
import { PageHeader } from '../../components/ui/PageHeader';
import { TableWrap, Table, Th, Td, TableRow } from '../../components/ui/Table';

/** Bar colours, in FORMATS order. */
const BAR = ['bg-brand', 'bg-brand-2', 'bg-fg-subtle'];

const STATUS_TONE = { pending: 'warning', approved: 'success', rejected: 'danger' } as const;
const TABLE_LABEL = { Quesitons: 'Question', Platforms: 'Platform', 'Questions Types': 'Question Type' } as const;

const summarize = (row: Record<string, unknown> | null): string => {
  if (!row) return '(untitled)';
  return (row.title as string) || (row.Name as string) || (row.name as string) || (row.questions as string) || '(untitled)';
};

const AdminDashboard = () => {
  const dispatch = useAppDispatch();
  const platforms = useAppSelector((s) => s.adminPlatforms.data);
  const questionTypes = useAppSelector((s) => s.adminQuestionTypes.data);
  const questions = useAppSelector((s) => s.adminQuestions.data);
  const profiles = useAppSelector((s) => s.profiles.data);
  const pendingChanges = useAppSelector((s) => s.pendingChanges.data);
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(fetchProfiles());
  }, [dispatch]);

  const contributorCount = profiles.filter((p) => p.role === 'contributor').length;
  const pendingSignups = profiles.filter((p) => p.role === 'pending').length;
  const pendingReview = pendingChanges.filter((c) => c.status === 'pending').length;

  const stats = [
    {
      label: 'Platforms', value: platforms.length, icon: Layers,
      to: '/admin/platforms',
      desc: 'Manage interview topics',
    },
    {
      label: 'Question Types', value: questionTypes.length, icon: ListChecks,
      to: '/admin/question-types',
      desc: 'Categorize questions',
    },
    {
      label: 'Questions', value: questions.length, icon: HelpCircle,
      to: '/admin/questions',
      desc: 'Interview question bank',
    },
    {
      label: 'Contributors', value: contributorCount, icon: Users,
      to: '/admin/contributors',
      desc: 'Approved contributor accounts',
    },
    {
      label: 'Pending Signups', value: pendingSignups, icon: UserCheck,
      to: '/admin/contributors',
      desc: 'Awaiting your approval',
    },
    {
      label: 'Pending Changes', value: pendingReview, icon: Inbox,
      to: '/admin/pending-changes',
      desc: 'Contributor submissions to review',
    },
  ];

  const kindById = new Map(questionTypes.map((t) => [t.id, detectQuestionKind(t.name)]));
  const bank = platforms
    .map((p) => {
      const own = questions.filter((q) => q.platformId === p.id);
      return {
        id: p.id, key: p.key, name: p.name, total: own.length,
        counts: FORMATS.map((f) => own.filter((q) => kindById.get(q.questionTypeId) === f.kind).length),
      };
    })
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total);

  const recentChanges = [...pendingChanges]
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    .slice(0, 6);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="What is in the question bank, and what needs your review."
        actions={
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success/10 text-success text-xs font-semibold border border-success/30">
            <TrendingUp size={12} />
            Synced with Supabase
          </div>
        }
      />

      {/* Stat cards */}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-3">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.label}
              onClick={() => navigate(stat.to)}
              style={{ '--i': i * 2 } as CSSProperties}
              className="rise group rounded-2xl border border-border bg-surface p-4 text-left transition-[border-color,translate] duration-300 ease-out-quint hover:-translate-y-1 hover:border-brand sm:p-5"
            >
              <div className="flex items-center justify-between gap-3 text-fg-muted">
                <span className="text-sm font-medium">{stat.label}</span>
                <Icon size={16} className="text-fg-subtle group-hover:text-brand" />
              </div>
              <div className="mt-3 text-4xl font-extrabold tracking-[-0.03em]"><CountUp value={stat.value} /></div>
              <div className="mt-1 text-xs text-fg-subtle">{stat.desc}</div>
            </button>
          );
        })}
      </div>

      <section aria-labelledby="bank" className="mb-8 rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 id="bank" className="text-lg font-bold">Questions by platform</h2>
          <ul className="flex flex-wrap gap-4 text-sm text-fg-muted">
            {FORMATS.map((f, i) => (
              <li key={f.kind} className="flex items-center gap-2">
                <span className={cn('h-2.5 w-2.5 rounded-sm', BAR[i])} />{f.name}
              </li>
            ))}
          </ul>
        </div>
        {bank.length === 0 ? (
          <p className="py-6 text-sm text-fg-subtle">No questions yet.</p>
        ) : (
          <div className="space-y-1">
            {bank.map((row, i) => (
              <button
                key={row.id}
                onClick={() => navigate(`/admin/questions?platform=${encodeURIComponent(row.key)}`)}
                aria-label={`${row.name}: ${FORMATS.map((f, k) => `${row.counts[k]} ${f.name.toLowerCase()}`).join(', ')}`}
                className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-4 rounded-xl px-2 py-2 text-left transition-colors hover:bg-surface-3"
              >
                <span className="w-24 shrink-0 truncate text-sm font-medium">{row.name}</span>
                <span className="flex h-6 min-w-0 flex-1">
                  <motion.span
                    className="flex h-full gap-0.5 overflow-hidden rounded-md"
                    initial={{ width: 0 }}
                    animate={{ width: `${(row.total / bank[0].total) * 100}%` }}
                    transition={{ duration: 0.8, delay: 0.1 + i * 0.05, ease: EASE_OUT }}
                  >
                    {row.counts.map((n, k) => n > 0 && <span key={k} className={BAR[k]} style={{ flexGrow: n }} />)}
                  </motion.span>
                </span>
                <span className="w-9 shrink-0 text-right text-sm tabular-nums text-fg-muted">{row.total}</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold">Recent submissions</h2>
          <button
            onClick={() => navigate('/admin/pending-changes')}
            className="text-xs font-semibold text-brand hover:underline"
          >
            View all
          </button>
        </div>
        <TableWrap>
          <Table>
            <thead>
              <tr><Th>Type</Th><Th>Summary</Th><Th>Submitted</Th><Th>Status</Th></tr>
            </thead>
            <tbody>
              {recentChanges.map((c) => (
                <TableRow key={c.id}>
                  <Td><Badge tone="brand">{TABLE_LABEL[c.targetTable]}</Badge></Td>
                  <Td className="max-w-[320px]">
                    <div className="line-clamp-1 text-sm">{summarize(c.payload ?? c.previous)}</div>
                  </Td>
                  <Td className="text-fg-subtle text-xs">{new Date(c.submittedAt).toLocaleDateString()}</Td>
                  <Td><Badge tone={STATUS_TONE[c.status]} className="capitalize">{c.status}</Badge></Td>
                </TableRow>
              ))}
              {recentChanges.length === 0 && (
                <TableRow>
                  <Td colSpan={4} className="text-center py-8 text-fg-subtle">No submissions yet</Td>
                </TableRow>
              )}
            </tbody>
          </Table>
        </TableWrap>
      </section>
    </div>
  );
};

export default AdminDashboard;
