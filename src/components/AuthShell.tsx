import { useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { EASE_OUT } from '../lib/motion';
import { EventLoop } from './EventLoop';
import { Logo } from './Logo';
import { TransitionLink } from './TransitionLink';
import { Input } from './ui/Input';
import { ThemeToggle } from './ui/ThemeToggle';

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.55, delay, ease: EASE_OUT },
});

/** Sign-in, sign-up and waiting screens: the form beside the running event loop. */
export const AuthShell = ({ title, description, children }: { title: string; description: string; children: ReactNode }) => (
  <div className="grid min-h-dvh bg-bg text-fg lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
    <div className="flex flex-col px-5 py-5 sm:px-10">
      <header className="flex items-center justify-between">
        <TransitionLink to="/" aria-label="IntHack home"><Logo height={36} /></TransitionLink>
        <ThemeToggle compact />
      </header>
      <main className="mx-auto my-auto w-full max-w-sm py-12">
        <motion.h1 {...rise(0.04)} className="text-4xl font-extrabold tracking-[-0.03em] sm:text-5xl">{title}</motion.h1>
        <motion.p {...rise(0.1)} className="mb-9 mt-3 text-base text-fg-muted">{description}</motion.p>
        <motion.div {...rise(0.16)}>{children}</motion.div>
      </main>
    </div>
    <aside aria-label="Event loop demo" className="dark relative hidden place-items-center overflow-hidden bg-bg-deep p-12 text-fg lg:grid">
      <motion.div
        initial={{ opacity: 0, x: 60 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8, delay: 0.15, ease: EASE_OUT }}
        className="w-full max-w-xl"
      >
        <EventLoop />
      </motion.div>
    </aside>
  </div>
);

/** Key it by attempt, so a repeated error shakes again. */
export const FormError = ({ children }: { children: ReactNode }) => (
  <div role="alert" className="shake flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-sm text-danger">
    <AlertCircle size={15} className="shrink-0" />
    <span>{children}</span>
  </div>
);

interface PasswordInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  minLength?: number;
}

export const PasswordInput = ({ onChange, ...rest }: PasswordInputProps) => {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Input
        type={visible ? 'text' : 'password'}
        onChange={(e) => onChange(e.target.value)}
        placeholder="••••••••"
        required
        className="pr-11"
        {...rest}
      />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-fg-muted transition-colors hover:bg-surface-3 hover:text-fg"
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
};
