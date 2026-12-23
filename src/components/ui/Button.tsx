import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'subtle';
type Size = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANTS: Record<Variant, string> = {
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

const SIZES: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-[15px] gap-2.5 rounded-xl',
  icon: 'h-10 w-10 p-0 justify-center rounded-xl',
  'icon-sm': 'h-8 w-8 p-0 justify-center rounded-lg',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { variant = 'primary', size = 'md', loading, leftIcon, rightIcon, className, children, disabled, ...rest },
    ref
  ) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center',
        'font-semibold select-none whitespace-nowrap',
        'transition-colors duration-150',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        VARIANTS[variant],
        SIZES[size],
        className
      )}
      {...rest}
    >
      {loading ? (
        <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-[spin-slow_0.7s_linear_infinite]" />
      ) : (
        <>
          {leftIcon}
          {children}
          {rightIcon}
        </>
      )}
    </button>
  )
);
Button.displayName = 'Button';
