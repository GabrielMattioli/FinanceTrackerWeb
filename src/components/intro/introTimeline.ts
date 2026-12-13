/**
 * One clock for the picture and the sound. OpeningIntro hands these to its CSS as custom
 * properties (animation delays) and introSound schedules its notes from the same numbers,
 * so retiming a beat here keeps the two in step. All values are milliseconds from the start.
 */
export const INTRO_TIMELINE = {
  /** The four chart bars rise one after another; each lands with a pluck. */
  barsStart: 150,
  barsStagger: 120,
  barDuration: 460,
  /** The trend line sweeps left to right over the bars (a whoosh panned the same way). */
  trendStart: 700,
  trendDuration: 520,
  arrowStart: 1180,
  /** The chart drops into the wallet ("ta")... */
  chartOut: 1420,
  chartOutDuration: 360,
  /** ...and the app icon lands ("DUM"): the main hit. */
  tileStart: 1560,
  tileDuration: 560,
  hit: 1580,
  walletStart: 1660,
  walletStagger: 90,
  walletDuration: 420,
  /** A coin glints on the wallet's clasp: "ka-ching". */
  coin: 2060,
  sheenStart: 2150,
  /** The FinanceTracker wordmark types itself in, letter by letter. */
  wordStart: 1950,
  wordStagger: 42,
  /** Zoom through the logo into the app. */
  exitStart: 3350,
  exitDuration: 650,
} as const;

export type IntroTimeline = typeof INTRO_TIMELINE;
