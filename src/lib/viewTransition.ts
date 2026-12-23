// Page and theme changes use the browser's View Transitions API where it
// exists. Elements that share a `view-transition-name` across two pages (a
// track's icon, for example) travel from one place to the other.

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const canTransition = () => 'startViewTransition' in document && !prefersReducedMotion();

let settle: (() => void) | null = null;

/** Called by the router once the new page has been committed to the DOM. */
export const pageCommitted = () => {
  settle?.();
  settle = null;
};

/** The old page stays frozen on screen until `pageCommitted`, for at most 700ms. */
export const transitionPage = (navigate: () => void) => {
  document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        settle = resolve;
        setTimeout(resolve, 700);
        navigate();
      })
  );
};

/** Reveal the new theme as a circle growing from `origin`. */
export const transitionTheme = (apply: () => void, origin: Element) => {
  if (!canTransition()) return apply();
  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const root = document.documentElement;
  root.dataset.transition = 'theme';
  const transition = document.startViewTransition(apply);
  transition.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 520, easing: 'cubic-bezier(0.65, 0, 0.35, 1)', pseudoElement: '::view-transition-new(root)' }
      )
    )
    .catch(() => {});
  transition.finished.finally(() => { delete root.dataset.transition; });
};

/** Inline style that names an element for the page transition. */
export const shared = (name: string) => ({ viewTransitionName: name.replace(/[^a-z0-9-]/gi, '-') });
