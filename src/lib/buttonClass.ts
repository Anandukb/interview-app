import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'subtle';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-brand-fg hover:bg-brand/90',
  secondary:
    'bg-surface text-fg border border-border hover:bg-surface-3 hover:border-border-strong',
  ghost:
    'bg-transparent text-fg-muted hover:bg-surface-3 hover:text-fg',
  danger:
    'bg-danger/10 text-danger border border-danger/25 hover:bg-danger/15 hover:border-danger/45',
  outline:
    'bg-transparent text-fg border border-border-strong hover:bg-surface-3 hover:border-brand/50',
  subtle:
    'bg-brand/10 text-brand border border-brand/20 hover:bg-brand/15 hover:border-brand/35',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-[15px] gap-2.5 rounded-xl',
  icon: 'h-10 w-10 p-0 justify-center rounded-xl',
  'icon-sm': 'h-8 w-8 p-0 justify-center rounded-lg',
};

/** The button look for links, which can't be <button> elements. */
export const buttonClass = ({ variant = 'primary', size = 'md', className }: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) =>
  cn(
    'inline-flex items-center justify-center font-semibold select-none whitespace-nowrap',
    'transition-[color,background-color,border-color,scale] duration-150 active:scale-[0.96] disabled:active:scale-100',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    className
  );
