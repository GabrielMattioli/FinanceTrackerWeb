import { useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { prefersReducedMotion } from '../hooks/useCountUp';

const REVEAL_MS = 560;

/**
 * Switches light/dark. Where the browser supports view transitions, the new theme spreads
 * out in a circle from the button instead of snapping; the icon turns sun ↔ moon.
 */
export default function ThemeToggle({ size = 18 }: { size?: number }) {
  const { theme, toggleTheme } = useTheme();
  // Bumped per click so the icon's turn replays (and doesn't play on first render).
  const [turns, setTurns] = useState(0);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const flip = () => {
      toggleTheme();
      setTurns((n) => n + 1);
    };

    if (typeof document.startViewTransition !== 'function' || prefersReducedMotion()) {
      flip();
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    // Only the whole page takes part in this transition (see .vt-theme in index.css).
    const root = document.documentElement;
    root.classList.add('vt-theme');
    const transition = document.startViewTransition(() => flushSync(flip));

    transition.ready
      .then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: REVEAL_MS, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' },
        );
      })
      .catch(() => {});
    transition.finished.finally(() => root.classList.remove('vt-theme')).catch(() => {});
  };

  const Icon = theme === 'dark' ? Sun : Moon;

  return (
    <button
      type="button"
      className="btn btn-ghost theme-toggle"
      onClick={handleClick}
      aria-label={theme === 'dark' ? 'Mudar para tema claro' : 'Mudar para tema escuro'}
      style={{ padding: '8px' }}
    >
      <span key={turns} className={turns > 0 ? 'theme-toggle-icon is-turning' : 'theme-toggle-icon'}>
        <Icon size={size} />
      </span>
    </button>
  );
}
