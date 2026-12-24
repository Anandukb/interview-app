import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

interface PageShellProps {
  children: ReactNode;
  /** The sticky top bar. Spans the full width, outside the content column. */
  nav: ReactNode;
  className?: string;
  /** Full-width opening scene, between the top bar and the content column. */
  hero?: ReactNode;
  /** Fill the viewport on large screens; children own their scroll regions. */
  workspace?: boolean;
}

export const PageShell = ({ children, nav, hero, className, workspace }: PageShellProps) => (
  <div className={cn('flex min-h-dvh flex-col bg-bg text-fg', workspace && 'lg:h-dvh lg:overflow-hidden')}>
    {nav}
    {hero}
    <main
      className={cn(
        'mx-auto w-full px-4 sm:px-6',
        workspace ? 'flex flex-1 flex-col py-4 lg:min-h-0' : 'max-w-6xl pb-20 pt-8 sm:pt-12 3xl:max-w-[88rem]',
        className
      )}
    >
      {children}
    </main>
  </div>
);
