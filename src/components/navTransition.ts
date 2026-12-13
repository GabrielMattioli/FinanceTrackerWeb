import { useLayoutEffect, type MouseEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { prefersReducedMotion } from '../hooks/useCountUp';

/**
 * Page changes from the sidebar run inside a view transition: the page cross-fades and the
 * active item's bar glides to the new item (see .nav-indicator and ::view-transition-*(page)
 * in index.css).
 *
 * NavLink's own `viewTransition` only works with a data router; this app uses <BrowserRouter>,
 * which commits navigations inside React.startTransition. So the transition's update callback
 * can't flushSync the navigation: it waits for the new location to commit instead
 * (useSettleNavigationTransition, mounted once in the layout).
 */

/** The pending view transition's "new page is on screen" signal. */
let settle: (() => void) | null = null;

/** Longest the old page stays frozen if the new one is slow to commit. */
const MAX_WAIT_MS = 900;

/** Settles the pending navigation transition once the new location has committed. */
export function useSettleNavigationTransition(): void {
  const location = useLocation();
  useLayoutEffect(() => {
    settle?.();
    settle = null;
  }, [location.key]);
}

/** Click handler for a sidebar link that navigates inside a view transition. */
export function useTransitionNavigate() {
  const navigate = useNavigate();
  const location = useLocation();

  return (event: MouseEvent<HTMLAnchorElement>, to: string) => {
    const plainClick =
      event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (
      !plainClick ||
      event.defaultPrevented ||
      to === location.pathname ||
      typeof document.startViewTransition !== 'function' ||
      prefersReducedMotion()
    ) {
      return; // NavLink navigates as usual.
    }

    event.preventDefault();
    document.startViewTransition(
      () =>
        new Promise<void>((resolve) => {
          settle?.();
          settle = resolve;
          navigate(to);
          window.setTimeout(() => {
            if (settle === resolve) settle = null;
            resolve();
          }, MAX_WAIT_MS);
        }),
    );
  };
}
