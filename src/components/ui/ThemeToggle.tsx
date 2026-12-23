import { flushSync } from 'react-dom';
import { Moon, Sun, Monitor } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme, type ThemeMode } from '../../theme/ThemeProvider';
import { spring } from '../../lib/motion';
import { transitionTheme } from '../../lib/viewTransition';
import { cn } from '../../lib/cn';

const ITEMS: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
  { value: 'light', label: 'Light', icon: <Sun size={14} /> },
  { value: 'system', label: 'System', icon: <Monitor size={14} /> },
  { value: 'dark', label: 'Dark', icon: <Moon size={14} /> },
];

const NEXT: Record<ThemeMode, ThemeMode> = { light: 'dark', dark: 'system', system: 'light' };

interface Props {
  compact?: boolean;
}

export const ThemeToggle = ({ compact }: Props) => {
  const { mode, setMode } = useTheme();
  const change = (next: ThemeMode, from: Element) => transitionTheme(() => flushSync(() => setMode(next)), from);

  if (compact) {
    return (
      <motion.button
        onClick={(e) => change(NEXT[mode], e.currentTarget)}
        aria-label={`Theme: ${mode}. Switch to ${NEXT[mode]}.`}
        title={`Theme: ${mode}`}
        className="relative h-9 w-9 inline-flex items-center justify-center rounded-xl
                   border border-border bg-surface text-fg-muted
                   hover:text-fg hover:border-border-strong transition-colors"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={mode}
            initial={{ opacity: 0, rotate: -60, scale: 0.6 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 60, scale: 0.6 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-0 grid place-items-center"
          >
            {ITEMS.find((i) => i.value === mode)?.icon}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme"
      className="inline-flex items-center gap-0.5 p-1 bg-surface-3 border border-border rounded-xl"
    >
      {ITEMS.map((item) => {
        const active = mode === item.value;
        return (
          <button
            key={item.value}
            role="radio"
            aria-checked={active}
            onClick={(e) => change(item.value, e.currentTarget)}
            className={cn(
              'relative inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors',
              active ? 'text-fg' : 'text-fg-muted hover:text-fg'
            )}
          >
            {active && (
              <motion.span
                layoutId="theme-toggle-bg"
                className="absolute inset-0 bg-surface rounded-lg shadow-sm"
                transition={spring}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {item.icon}
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
