/**
 * Shared state for playing on a phone or tablet.
 *
 * The on-screen joystick and buttons (src/ui/touchPad.ts) write here, and Controls reads
 * from here, so the knight does not care whether a finger or a keyboard moved it.
 */

/** What the on-screen controls are asking for right now. */
export const touchInput = {
  /** Walk direction with length 0 or 1. */
  x: 0,
  y: 0,
  attack: false,
  dodge: false,
  interact: false,

  /** Forget queued button presses (the joystick is kept). */
  clearPresses(): void {
    this.attack = false;
    this.dodge = false;
    this.interact = false;
  },

  /** Forget everything, including the joystick. */
  release(): void {
    this.x = 0;
    this.y = 0;
    this.clearPresses();
  },
};

function mediaQuery(query: string): MediaQueryList | null {
  return typeof window.matchMedia === 'function' ? window.matchMedia(query) : null;
}

// Keep the same wording as the "turn your phone" rule in index.html.
const portraitPhone = mediaQuery('(orientation: portrait) and (pointer: coarse)');

let touchMode = Boolean(mediaQuery('(pointer: coarse)')?.matches);

// A touchscreen laptop starts in keyboard mode and switches the first time the screen is touched.
window.addEventListener(
  'touchstart',
  () => {
    touchMode = true;
  },
  { passive: true },
);

/** Should the game show touch controls and touch-friendly hints? */
export function isTouchMode(): boolean {
  return touchMode;
}

/** A phone held upright. The page shows a "turn your phone" message and the game pauses. */
export function isPortraitPhone(): boolean {
  return Boolean(portraitPhone?.matches);
}

/** Fullscreen hides the browser's address bar. iPhones do not support it, so check first. */
export function canFullscreen(): boolean {
  return Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen);
}

export function isFullscreen(): boolean {
  return Boolean(document.fullscreenElement);
}

export async function toggleFullscreen(): Promise<void> {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    // Android can hold the screen sideways while in fullscreen; other browsers just say no.
    const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    await orientation.lock?.('landscape').catch(() => undefined);
  } catch {
    // Fullscreen is a nice extra; the game works without it.
  }
}
