import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Stronger border on hover, for clickable cards. */
  hoverable?: boolean;
  /** Remove padding so children manage their own. */
  bleed?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, hoverable, bleed, ...rest }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-2xl border border-border bg-surface',
        !bleed && 'p-5',
        hoverable && 'transition-[border-color,translate] duration-300 ease-out-quint hover:-translate-y-1 hover:border-border-strong',
        className
      )}
      {...rest}
    />
  )
);
Card.displayName = 'Card';

export const CardHeader = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('mb-4 flex items-center gap-2', className)}>{children}</div>
);

export const CardTitle = ({ children, className }: { children: ReactNode; className?: string }) => (
  <h3 className={cn('text-sm font-semibold text-fg', className)}>{children}</h3>
);
