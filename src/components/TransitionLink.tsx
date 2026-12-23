import type { MouseEvent } from 'react';
import { Link, useLocation, useNavigate, useResolvedPath, type LinkProps } from 'react-router-dom';
import { canTransition, transitionPage } from '../lib/viewTransition';

/** A router link that animates between the two pages. */
export const TransitionLink = ({ to, onClick, ...rest }: Omit<LinkProps, 'reloadDocument'>) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const target = useResolvedPath(to);

  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    const newTab = e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey;
    if (e.defaultPrevented || newTab || target.pathname === pathname || !canTransition()) return;
    e.preventDefault();
    transitionPage(() => navigate(to));
  };

  return <Link to={to} onClick={handleClick} {...rest} />;
};
