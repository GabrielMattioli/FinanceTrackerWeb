import { useEffect, type CSSProperties } from 'react';
import { playAchievementSound } from '../intro/introSound';
import { readIntroPrefs } from '../intro/introPrefs';

/** A fixed, hand-tuned spread of coins: a varied toss without randomness between renders. */
const COINS = Array.from({ length: 18 }, (_, i) => {
  const side = i % 2 === 0 ? -1 : 1;
  const spread = 40 + ((i * 53) % 190);
  return {
    x: `${side * spread}px`,
    peak: `${-(38 + ((i * 29) % 56))}px`,
    fall: `${110 + ((i * 41) % 120)}px`,
    size: `${12 + ((i * 7) % 8)}px`,
    delay: `${120 + ((i * 37) % 160)}ms`,
    green: i % 3 === 0,
  };
});

interface AllCaughtUpProps {
  /** The count just reached zero: pop the badge, throw coins and play the coin chime. */
  celebrate: boolean;
}

/** Pending page's empty state: "Tudo em dia!", celebrated when you clear the last one. */
export function AllCaughtUp({ celebrate }: AllCaughtUpProps) {
  useEffect(() => {
    if (celebrate && readIntroPrefs().sound) playAchievementSound();
  }, [celebrate]);

  return (
    <div className={celebrate ? 'caught-up is-celebrating' : 'caught-up'} role="status">
      {celebrate && (
        <div className="caught-up-coins" aria-hidden="true">
          {COINS.map((coin, i) => (
            <span
              key={i}
              className={coin.green ? 'caught-up-coin is-green' : 'caught-up-coin'}
              style={
                {
                  '--x': coin.x,
                  '--peak': coin.peak,
                  '--fall': coin.fall,
                  '--size': coin.size,
                  '--delay': coin.delay,
                } as CSSProperties
              }
            >
              <span />
            </span>
          ))}
        </div>
      )}

      <div className="caught-up-badge" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path className="caught-up-check" d="M20 6 9 17l-5-5" pathLength={1} />
        </svg>
      </div>
      <h3>Tudo em dia!</h3>
      <p>Nenhuma transação esperando categoria.</p>
      <p className="caught-up-hint">Importe um extrato CSV para trazer novas transações.</p>
    </div>
  );
}
