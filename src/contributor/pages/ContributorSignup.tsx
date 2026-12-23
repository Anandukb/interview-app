import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAppDispatch } from '../../store/hooks';
import { initAdminAuth } from '../../store/slices/adminAuthSlice';
import { AuthShell, FormError, PasswordInput } from '../../components/AuthShell';
import { TransitionLink } from '../../components/TransitionLink';
import { Button } from '../../components/ui/Button';
import { Input, Field } from '../../components/ui/Input';

const ContributorSignup = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [awaitingEmailConfirm, setAwaitingEmailConfirm] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    setLoading(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    if (data.session) {
      await dispatch(initAdminAuth());
      navigate('/contributor/dashboard', { replace: true });
      return;
    }

    setAwaitingEmailConfirm(true);
  };

  if (awaitingEmailConfirm) {
    return (
      <AuthShell title="Check your email" description={`We sent a confirmation link to ${email}.`}>
        <p className="text-sm text-fg-muted">
          Once you have confirmed your address, a superadmin still needs to approve your account.
        </p>
        <TransitionLink to="/contributor/login" className="mt-6 inline-block text-sm font-semibold text-brand underline-offset-4 hover:underline">
          Back to sign in
        </TransitionLink>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Request access" description="A superadmin approves every new contributor.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Email" required>
          <Input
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
          <PasswordInput value={password} onChange={setPassword} autoComplete="new-password" minLength={6} />
        </Field>
        <Field label="Confirm password" required>
          <PasswordInput value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" minLength={6} />
        </Field>
        {error && <FormError>{error}</FormError>}
        <Button type="submit" loading={loading} className="w-full" size="lg">Request access</Button>
      </form>
      <p className="mt-6 text-sm text-fg-muted">
        Already have an account?{' '}
        <TransitionLink to="/contributor/login" className="font-semibold text-brand underline-offset-4 hover:underline">
          Sign in
        </TransitionLink>
      </p>
    </AuthShell>
  );
};

export default ContributorSignup;
