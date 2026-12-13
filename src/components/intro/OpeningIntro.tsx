import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type AnimationEvent,
  type CSSProperties,
} from 'react';
import { INTRO_TIMELINE as T } from './introTimeline';
import { startIntroSound, type IntroSound } from './introSound';
import {
  markPlayedThisLaunch,
  onIntroReplay,
  readIntroPrefs,
  shouldPlayOnLaunch,
} from './introPrefs';
import './openingIntro.css';

const ms = (value: number) => `${value}ms`;

/** The timeline as CSS custom properties: the stylesheet's delays read these. */
const TIMELINE_VARS = {
  '--t-bars': ms(T.barsStart),
  '--t-bar-stagger': ms(T.barsStagger),
  '--t-bar-dur': ms(T.barDuration),
  '--t-trend': ms(T.trendStart),
  '--t-trend-dur': ms(T.trendDuration),
  '--t-arrow': ms(T.arrowStart),
  '--t-chart-out': ms(T.chartOut),
  '--t-chart-out-dur': ms(T.chartOutDuration),
  '--t-tile': ms(T.tileStart),
  '--t-tile-dur': ms(T.tileDuration),
  '--t-hit': ms(T.hit),
  '--t-wallet': ms(T.walletStart),
  '--t-wallet-stagger': ms(T.walletStagger),
  '--t-wallet-dur': ms(T.walletDuration),
  '--t-coin': ms(T.coin),
  '--t-sheen': ms(T.sheenStart),
  '--t-word': ms(T.wordStart),
  '--t-word-stagger': ms(T.wordStagger),
  '--t-exit': ms(T.exitStart),
  '--t-exit-dur': ms(T.exitDuration),
} as CSSProperties;

/** Bar heights (in the 200-unit artboard): up, up, a dip, then the breakout. */
const BARS = [
  { x: 44, h: 36 },
  { x: 74, h: 62 },
  { x: 104, h: 50 },
  { x: 134, h: 96 },
];
const BAR_WIDTH = 22;
const BAR_BOTTOM = 160;

/** The lucide "wallet" glyph the app uses everywhere (sidebar, login, app icon). */
const WALLET_PATHS = [
  'M21 12V7H5a2 2 0 0 1 0-4h14v4',
  'M3 5v14a2 2 0 0 0 2 2h16v-5',
  'M18 12a2 2 0 0 0 0 4h4v-4Z',
];

const SPARKS = Array.from({ length: 14 }, (_, i) => ({
  angle: `${i * (360 / 14) + ((i * 37) % 17) - 8}deg`,
  distance: `${17 + ((i * 7) % 11)}vmin`,
}));

const WORD_MAIN = 'Finance';
const WORD_ACCENT = 'Tracker';

interface IntroSceneProps {
  onDone: () => void;
}

function IntroScene({ onDone }: IntroSceneProps) {
  const [leaving, setLeaving] = useState(false);
  const soundRef = useRef<IntroSound | null>(null);

  const skip = useCallback(() => {
    setLeaving(true);
    soundRef.current?.stop(320);
  }, []);

  useEffect(() => {
    markPlayedThisLaunch();
    const startedAt = performance.now();
    const sound = readIntroPrefs().sound
      ? startIntroSound(() => performance.now() - startedAt)
      : null;
    soundRef.current = sound;

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        skip();
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      window.removeEventListener('keydown', onKey);
      // Let the chord's tail ring out under the app instead of cutting it.
      sound?.stop(900);
      soundRef.current = null;
    };
  }, [skip]);

  const handleAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
    const isExit = event.animationName === 'ftIntroOut' || event.animationName === 'ftIntroSkip';
    if (event.target === event.currentTarget && isExit) {
      onDone();
    }
  };

  let letterIndex = 0;
  const letters = (word: string, accent: boolean) =>
    [...word].map((char) => {
      const i = letterIndex++;
      return (
        <span
          key={i}
          className={accent ? 'ft-intro__letter is-accent' : 'ft-intro__letter'}
          style={{ '--i': i } as CSSProperties}
        >
          {char}
        </span>
      );
    });

  return (
    <div
      className={leaving ? 'ft-intro is-leaving' : 'ft-intro'}
      style={TIMELINE_VARS}
      onClick={skip}
      onAnimationEnd={handleAnimationEnd}
    >
      <div className="ft-intro__grid" aria-hidden="true" />

      <div className="ft-intro__stage" aria-hidden="true">
        <div className="ft-intro__emblem">
          <div className="ft-intro__glow" />
          <div className="ft-intro__burst">
            {SPARKS.map((spark, i) => (
              <span
                key={i}
                className="ft-intro__spark"
                style={{ '--i': i, '--a': spark.angle, '--d': spark.distance } as CSSProperties}
              />
            ))}
          </div>

          <svg className="ft-intro__mark" viewBox="0 0 200 200" focusable="false">
            <defs>
              <linearGradient id="ftIntroTileFill" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#22c55e" />
                <stop offset="1" stopColor="#15803d" />
              </linearGradient>
              <linearGradient id="ftIntroBarFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#86efac" />
                <stop offset="1" stopColor="#16a34a" />
              </linearGradient>
              <linearGradient id="ftIntroSheenFill" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#fff" stopOpacity="0" />
                <stop offset="0.5" stopColor="#fff" stopOpacity="0.5" />
                <stop offset="1" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
              <clipPath id="ftIntroTileClip">
                <rect x="20" y="20" width="160" height="160" rx="36" />
              </clipPath>
            </defs>

            {/* Act 2: the app icon. */}
            <g className="ft-intro__tile">
              <rect x="20" y="20" width="160" height="160" rx="36" fill="url(#ftIntroTileFill)" />
              <g clipPath="url(#ftIntroTileClip)">
                <rect className="ft-intro__sheen" x="-60" y="0" width="60" height="200" fill="url(#ftIntroSheenFill)" />
              </g>
            </g>
            <g
              className="ft-intro__wallet"
              transform="translate(46 46) scale(4.5)"
              fill="none"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {WALLET_PATHS.map((d, i) => (
                <path key={d} d={d} pathLength={1} style={{ '--i': i } as CSSProperties} />
              ))}
            </g>
            <circle className="ft-intro__coin" cx="134" cy="109" r="3.6" fill="#fde047" />
            <path
              className="ft-intro__star"
              d="M162 26 Q163.6 36.4 174 38 Q163.6 39.6 162 50 Q160.4 39.6 150 38 Q160.4 36.4 162 26Z"
              fill="#fff"
            />

            {/* Act 1: the chart, which then drops into the wallet. */}
            <g className="ft-intro__chart">
              {BARS.map((bar, i) => (
                <rect
                  key={bar.x}
                  className="ft-intro__bar"
                  x={bar.x}
                  y={BAR_BOTTOM - bar.h}
                  width={BAR_WIDTH}
                  height={bar.h}
                  rx="5"
                  fill="url(#ftIntroBarFill)"
                  style={{ '--i': i } as CSSProperties}
                />
              ))}
              <polyline
                className="ft-intro__trend"
                points="34,134 55,112 85,86 115,98 150,56"
                pathLength={1}
              />
              <path className="ft-intro__arrow" d="M134.5 59.8 L150 56 L151.1 72" pathLength={1} />
            </g>
          </svg>
        </div>

        <div className="ft-intro__word">
          {letters(WORD_MAIN, false)}
          {letters(WORD_ACCENT, true)}
        </div>
      </div>

      <button
        type="button"
        className="ft-intro__skip"
        onClick={(event) => {
          event.stopPropagation();
          skip();
        }}
      >
        Pular
      </button>
    </div>
  );
}

/**
 * The opening title card: plays once per launch of the app (tab or installed window),
 * over the app while it loads, and again on request from Settings.
 */
export default function OpeningIntro() {
  const nextId = useRef(1);
  const [playId, setPlayId] = useState<number | null>(() => (shouldPlayOnLaunch() ? 0 : null));

  useEffect(() => onIntroReplay(() => setPlayId(nextId.current++)), []);

  if (playId === null) return null;
  return <IntroScene key={playId} onDone={() => setPlayId(null)} />;
}
