/**
 * The intro's hand-off: the icon on the title card flies into the sidebar logo, taking on
 * its size, colors and glyph proportions, while the dark backdrop fades to reveal the app.
 * When it lands, the overlay is removed and the real logo is exactly where the icon was.
 */

export interface FlightParts {
  backdrop: HTMLDivElement;
  emblem: HTMLDivElement;
  word: HTMLDivElement;
  glow: HTMLDivElement;
  /** The green app-icon tile, faded out on the way. */
  tile: SVGRectElement;
  /** The sidebar logo's accent fill, faded in on the way. */
  tint: SVGRectElement;
  /** The wallet glyph (stroke = currentColor). */
  wallet: SVGGElement;
  /** Wrapper that scales the glyph to the sidebar logo's proportions. */
  walletFit: SVGGElement;
  coin: SVGCircleElement;
  star: SVGPathElement;
}

const LOGO_SELECTOR = '.sidebar-logo .logo-icon';

/** Share of the emblem the tile covers (a 160 tile on a 200 artboard). */
const TILE_SHARE = 160 / 200;
/** Glyph-to-tile ratio: the intro's (108 on 160) and the sidebar's (20px icon on 36px). */
const GLYPH_FIT = 20 / 36 / (108 / 160);

const FLIGHT_MS = 850;
const EASE = 'cubic-bezier(0.65, 0, 0.25, 1)';

/** The sidebar logo, when it is on screen (not on the login page or a closed mobile drawer). */
export function findLogoTarget(): HTMLElement | null {
  if (typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return null;
  }
  const logo = document.querySelector<HTMLElement>(LOGO_SELECTOR);
  if (!logo) return null;
  const rect = logo.getBoundingClientRect();
  const onScreen = rect.width > 0 && rect.right > 0 && rect.bottom > 0
    && rect.left < window.innerWidth && rect.top < window.innerHeight;
  return onScreen ? logo : null;
}

export function flyIntoLogo(parts: FlightParts, target: HTMLElement): Promise<void> {
  const from = parts.emblem.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const scale = to.width / (from.width * TILE_SHARE);
  const glyphColor = getComputedStyle(target).color;

  const along = { duration: FLIGHT_MS, easing: EASE, fill: 'forwards' } as const;
  const quick = (duration: number) => ({ duration, easing: 'ease-out', fill: 'forwards' } as const);

  // The real logo stays hidden under the flight so there is only ever one.
  target.style.visibility = 'hidden';

  parts.word.animate([{ opacity: 0, transform: 'translateY(14px)' }], { ...quick(280), easing: 'ease-in' });
  parts.glow.animate([{ opacity: 0 }], quick(300));
  parts.coin.animate([{ opacity: 0 }], quick(250));
  parts.star.animate([{ opacity: 0 }], quick(200));
  parts.backdrop.animate([{ opacity: 0 }], { duration: FLIGHT_MS * 0.9, easing: 'ease-in-out', fill: 'forwards' });

  parts.tile.animate(
    [{ opacity: 1 }, { opacity: 1, offset: 0.25 }, { opacity: 0, offset: 0.85 }, { opacity: 0 }],
    along,
  );
  parts.tint.animate(
    [{ opacity: 0 }, { opacity: 0, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 1 }],
    along,
  );
  parts.wallet.animate([{ color: '#ffffff' }, { color: glyphColor }], along);
  parts.walletFit.animate([{ transform: 'scale(1)' }, { transform: `scale(${GLYPH_FIT})` }], along);

  const flight = parts.emblem.animate(
    [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${scale})` }],
    along,
  );

  return flight.finished.then(
    () => {
      target.style.visibility = '';
      // A small "caught it" bounce as the real logo takes over.
      target.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }],
        { duration: 340, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
      );
    },
    () => {
      target.style.visibility = '';
    },
  );
}
