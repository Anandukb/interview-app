import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Layers, ListChecks, HelpCircle, TrendingUp, Users, UserCheck, Inbox,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { fetchProfiles } from '../../store/slices/profilesSlice';
import { Badge } from '../../components/ui/Badge';
import { PageHeader } from '../../components/ui/PageHeader';
import { TableWrap, Table, Th, Td, TableRow } from '../../components/ui/Table';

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
      <div className="mb-8 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <button
              key={stat.label}
              onClick={() => navigate(stat.to)}
              className="group bg-surface p-4 text-left transition-colors hover:bg-surface-2 sm:p-5"
            >
              <div className="flex items-center justify-between gap-3 text-fg-muted">
                <span className="text-sm font-medium">{stat.label}</span>
                <Icon size={16} className="text-fg-subtle group-hover:text-brand" />
              </div>
              <div className="mt-2 text-3xl font-bold tabular-nums">{stat.value}</div>
              <div className="mt-1 text-xs text-fg-subtle">{stat.desc}</div>
            </button>
          );
        })}
      </div>

      {/* Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold">Platforms</h2>
            <button
              onClick={() => navigate('/admin/platforms')}
              className="text-xs font-semibold text-brand hover:underline"
            >
              View all
            </button>
          </div>
          <TableWrap>
            <Table>
              <thead>
                <tr><Th>Name</Th><Th>Key</Th></tr>
              </thead>
              <tbody>
                {platforms.slice(0, 5).map((p) => (
                  <TableRow key={p.id}>
                    <Td>
                      <span className="inline-flex items-center gap-2">
                        {p.color && (
                          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
                        )}
                        <span className="font-medium">{p.name}</span>
                      </span>
                    </Td>
                    <Td><Badge tone="brand"><code className="font-mono">{p.key}</code></Badge></Td>
                  </TableRow>
                ))}
                {platforms.length === 0 && (
                  <TableRow>
                    <Td colSpan={2} className="text-center py-8 text-fg-subtle">No platforms yet</Td>
                  </TableRow>
                )}
              </tbody>
            </Table>
          </TableWrap>
        </section>

        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold">Question Types</h2>
            <button
              onClick={() => navigate('/admin/question-types')}
              className="text-xs font-semibold text-brand hover:underline"
            >
              View all
            </button>
          </div>
          <TableWrap>
            <Table>
              <thead>
                <tr><Th>Name</Th><Th>ID</Th></tr>
              </thead>
              <tbody>
                {questionTypes.slice(0, 5).map((qt) => (
                  <TableRow key={qt.id}>
                    <Td className="font-medium">{qt.name}</Td>
                    <Td><Badge tone="success"><code className="font-mono">#{qt.id}</code></Badge></Td>
                  </TableRow>
                ))}
                {questionTypes.length === 0 && (
                  <TableRow>
                    <Td colSpan={2} className="text-center py-8 text-fg-subtle">No types yet</Td>
                  </TableRow>
                )}
              </tbody>
            </Table>
          </TableWrap>
        </section>
      </div>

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
