import { LogOut } from 'lucide-react';
import { useAppDispatch } from '../../store/hooks';
import { logoutAdmin, type AdminRole } from '../../store/slices/adminAuthSlice';
import { AuthShell } from '../../components/AuthShell';
import { Button } from '../../components/ui/Button';

const AdminAwaitingApproval = ({ role }: { role: AdminRole | null }) => {
  const dispatch = useAppDispatch();
  const rejected = role === 'rejected';

  return (
    <AuthShell
      title={rejected ? 'Access revoked' : 'Awaiting approval'}
      description={
        rejected
          ? 'A superadmin has revoked your access to the admin panel. Contact them if you think this is a mistake.'
          : 'Your account exists, but a superadmin still needs to approve it. Check back later.'
      }
    >
      <Button variant="secondary" onClick={() => dispatch(logoutAdmin())} leftIcon={<LogOut size={14} />}>Sign out</Button>
    </AuthShell>
  );
};

export default AdminAwaitingApproval;
