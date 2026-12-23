import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { loginAdmin, clearAdminAuthError } from '../../store/slices/adminAuthSlice';
import { AuthShell, FormError, PasswordInput } from '../../components/AuthShell';
import { TransitionLink } from '../../components/TransitionLink';
import { Button } from '../../components/ui/Button';
import { Input, Field } from '../../components/ui/Input';

const AdminLogin = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, loading, error } = useAppSelector((s) => s.adminAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (isAuthenticated) navigate('/admin/dashboard', { replace: true });
  }, [isAuthenticated, navigate]);

  useEffect(() => () => { dispatch(clearAdminAuthError()); }, [dispatch]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    dispatch(loginAdmin({ email: email.trim(), password }));
  };

  return (
    <AuthShell title="Admin sign in" description="Manage the question bank and review submissions.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Email" required>
          <Input
            id="admin-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            autoFocus
            required
          />
        </Field>
        <Field label="Password" required>
          <PasswordInput id="admin-password" value={password} onChange={setPassword} autoComplete="current-password" />
        </Field>
        {error && <FormError>{error}</FormError>}
        <Button type="submit" loading={loading} className="w-full" size="lg">Sign in</Button>
      </form>
      <p className="mt-6 text-sm text-fg-muted">
        Here to contribute?{' '}
        <TransitionLink to="/contributor/login" className="font-semibold text-brand underline-offset-4 hover:underline">
          Contributor sign in
        </TransitionLink>
      </p>
    </AuthShell>
  );
};

export default AdminLogin;
