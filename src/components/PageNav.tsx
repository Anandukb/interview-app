import { Fragment, type ReactNode } from 'react';
import { shared } from '../lib/viewTransition';
import { TransitionLink } from './TransitionLink';
import { ThemeToggle } from './ui/ThemeToggle';
import { Logo, LogoMark } from './Logo';

export interface Crumb {
  label: string;
  /** Omit for the current page. */
  to?: string;
}

interface PageNavProps {
  crumbs?: Crumb[];
  /** Right-side controls. The theme toggle is always appended. */
  actions?: ReactNode;
}

export const PageNav = ({ crumbs = [], actions }: PageNavProps) => (
  <header className="glass sticky top-0 z-40 border-b border-border" style={shared('site-nav')}>
    <div className="mx-auto flex h-14 w-full items-center justify-between gap-3 px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <TransitionLink to="/" aria-label="IntHack home" className="shrink-0">
          {crumbs.length === 0 ? (
            <Logo height={36} />
          ) : (
            <>
              <LogoMark size={32} className="sm:hidden" />
              <Logo height={36} className="hidden sm:block" />
            </>
          )}
        </TransitionLink>

        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
            {crumbs.map((c) => (
              <Fragment key={c.label}>
                <span aria-hidden className="text-border-strong">/</span>
                {c.to ? (
                  <TransitionLink to={c.to} className="shrink-0 text-fg-muted transition-colors hover:text-fg hover:underline underline-offset-4">
                    {c.label}
                  </TransitionLink>
                ) : (
                  <span aria-current="page" className="truncate font-semibold">{c.label}</span>
                )}
              </Fragment>
            ))}
          </nav>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {actions}
        <ThemeToggle compact />
      </div>
    </div>
    <div aria-hidden className="scroll-progress absolute inset-x-0 -bottom-px h-0.5 bg-brand" />
  </header>
);
