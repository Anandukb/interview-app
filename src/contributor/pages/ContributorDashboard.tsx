import type { CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { Inbox, Clock3, CheckCircle2, XCircle, ArrowRight, HelpCircle, Layers, ListChecks } from 'lucide-react';
import { useAppSelector } from '../../store/hooks';
import { CountUp } from '../../components/CountUp';
import { Badge } from '../../components/ui/Badge';
import { PageHeader } from '../../components/ui/PageHeader';
import { TableWrap, Table, Th, Td, TableRow } from '../../components/ui/Table';

const STATUS_TONE = { pending: 'warning', approved: 'success', rejected: 'danger' } as const;
const TABLE_LABEL = { Quesitons: 'Question', Platforms: 'Platform', 'Questions Types': 'Question Type' } as const;

const summarize = (row: Record<string, unknown> | null): string => {
  if (!row) return '(untitled)';
  return (row.title as string) || (row.Name as string) || (row.name as string) || (row.questions as string) || '(untitled)';
};

const ContributorDashboard = () => {
  const navigate = useNavigate();
  const mine = useAppSelector((s) => s.pendingChanges.data);

  const pendingCount = mine.filter((c) => c.status === 'pending').length;
  const approvedCount = mine.filter((c) => c.status === 'approved').length;
  const rejectedCount = mine.filter((c) => c.status === 'rejected').length;

  const stats = [
    { label: 'Total Submissions', value: mine.length, icon: Inbox },
    { label: 'Pending Review',    value: pendingCount,  icon: Clock3 },
    { label: 'Approved',          value: approvedCount, icon: CheckCircle2 },
    { label: 'Rejected',          value: rejectedCount, icon: XCircle },
  ];

  const quickActions = [
    { label: 'Propose a Question',     to: '/contributor/questions',       icon: HelpCircle },
    { label: 'Propose a Platform',     to: '/contributor/platforms',       icon: Layers },
    { label: 'Propose a Question Type', to: '/contributor/question-types', icon: ListChecks },
  ];

  const recent = [...mine]
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    .slice(0, 8);

  return (
    <div>
      <PageHeader
        title="Your contributions"
        description="Everything you submit here is reviewed by a superadmin before it goes live."
      />

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} style={{ '--i': i * 2 } as CSSProperties} className="rise rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex items-center justify-between gap-3 text-fg-muted">
                <span className="text-sm font-medium">{stat.label}</span>
                <Icon size={16} className="text-fg-subtle" />
              </div>
              <div className="mt-3 text-4xl font-extrabold tracking-[-0.03em]"><CountUp value={stat.value} /></div>
            </div>
          );
        })}
      </div>

      <div className="mb-8">
        <h2 className="text-base font-semibold mb-3">Quick actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {quickActions.map((a) => {
            const Icon = a.icon;
            return (
              <button
                key={a.to}
                onClick={() => navigate(a.to)}
                className="group flex items-center gap-3 bg-surface border border-border rounded-2xl p-4 text-left transition-[border-color,translate] duration-300 ease-out-quint hover:-translate-y-1 hover:border-brand"
              >
                <span className="h-10 w-10 grid place-items-center rounded-lg bg-brand/12 text-brand shrink-0">
                  <Icon size={18} />
                </span>
                <span className="flex-1 text-sm font-semibold">{a.label}</span>
                <ArrowRight size={14} className="text-fg-subtle group-hover:text-brand transition-[translate,color] group-hover:translate-x-1" />
              </button>
            );
          })}
        </div>
      </div>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-semibold">Recent submissions</h2>
          <button
            onClick={() => navigate('/contributor/pending-changes')}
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
              {recent.map((c) => (
                <TableRow key={c.id}>
                  <Td><Badge tone="brand">{TABLE_LABEL[c.targetTable]}</Badge></Td>
                  <Td className="max-w-[280px]">
                    <div className="line-clamp-1 text-sm">{summarize(c.payload ?? c.previous)}</div>
                  </Td>
                  <Td className="text-fg-subtle text-xs">{new Date(c.submittedAt).toLocaleDateString()}</Td>
                  <Td><Badge tone={STATUS_TONE[c.status]} className="capitalize">{c.status}</Badge></Td>
                </TableRow>
              ))}
              {recent.length === 0 && (
                <TableRow>
                  <Td colSpan={4} className="text-center py-10 text-fg-subtle">
                    Nothing submitted yet — try one of the quick actions above.
                  </Td>
                </TableRow>
              )}
            </tbody>
          </Table>
        </TableWrap>
      </section>
    </div>
  );
};

export default ContributorDashboard;
