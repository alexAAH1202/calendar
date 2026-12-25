import type { Modifier } from '@dnd-kit/core';

/** How big everything is drawn on this device. "auto" makes big screens (22" and up) smaller so more fits. */
export type ScreenSize = 'auto' | '1' | '0.9' | '0.8' | '0.7' | '0.6' | '0.5' | '0.4';

export const SCREEN_SIZES: { value: ScreenSize; label: string }[] = [
  { value: 'auto', label: 'Automatic' },
  { value: '1', label: '100%' },
  { value: '0.9', label: '90%' },
  { value: '0.8', label: '80%' },
  { value: '0.7', label: '70%' },
  { value: '0.6', label: '60%' },
  { value: '0.5', label: '50%' },
  { value: '0.4', label: '40%' },
];

const KEY = 'fwc:screenSize';
const LAYOUT_KEY = 'fwc:layout';
/** Screens at least this wide (CSS px) count as big. */
export const BIG_SCREEN = 1700;
export const AUTO_BIG = 0.75;
/** The width the wall layout is drawn at on a big touch screen; the browser scales it to fit. */
export const WALL_WIDTH = 1920;
/** A screen whose short side is narrower than this (CSS px) is a phone. */
export const PHONE_SHORT_SIDE = 460;

/** Side by side (wall) or the phone's Day list. */
export type Layout = 'auto' | 'wall' | 'phone';
export const LAYOUTS: { value: Layout; label: string }[] = [
  { value: 'auto', label: 'Automatic' },
  { value: 'wall', label: 'Wall (side by side)' },
  { value: 'phone', label: 'Phone' },
];

const read = <T extends string>(key: string, ok: readonly T[], fallback: T): T => {
  try {
    const v = window.localStorage.getItem(key) as T | null;
    return v && ok.includes(v) ? v : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, v: string) => {
  try {
    window.localStorage.setItem(key, v);
  } catch {
    /* storage blocked: lasts until the page reloads */
  }
};

export const readScreenSize = (): ScreenSize => read(KEY, SCREEN_SIZES.map((x) => x.value), 'auto');
export const readLayout = (): Layout => read(LAYOUT_KEY, LAYOUTS.map((x) => x.value), 'auto');

/** Phones and tablets (where the page width can be set), as opposed to desktop browsers (zoomed instead). */
const touchDevice = () => /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

/** The screen's sides in CSS px at normal size, whatever page width has been set. */
export function screenSides() {
  const a = window.screen.width;
  const b = window.screen.height;
  return { short: Math.min(a, b), long: Math.max(a, b), landscape: window.matchMedia('(orientation: landscape)').matches };
}

export function phoneLayout(choice: Layout, shortSide: number): boolean {
  return choice === 'phone' || (choice === 'auto' && shortSide < PHONE_SHORT_SIDE);
}
export const isPhoneLayout = () => phoneLayout(readLayout(), screenSides().short);

/** Desktop browsers: how much to zoom the page. */
export function zoomFor(choice: ScreenSize, width: number): number {
  if (choice === 'auto') return width >= BIG_SCREEN ? AUTO_BIG : 1;
  return Number(choice);
}

/**
 * Touch screens: the page width to lay out at (the browser scales it to fill the screen), or undefined
 * for the device's own width. Automatic draws the wall at least 1920 wide in landscape, so a big screen
 * with dense pixels gets the side-by-side layout with smaller text.
 */
export function pageWidthFor(choice: ScreenSize, phone: boolean, sides: { short: number; long: number; landscape: boolean }): number | undefined {
  const base = sides.landscape ? sides.long : sides.short;
  if (choice === 'auto') return !phone && sides.landscape && base < WALL_WIDTH ? WALL_WIDTH : undefined;
  const s = Number(choice);
  return s === 1 ? undefined : Math.round(base / s);
}

let current = 1;
/** The zoom in use now (1 = full size). */
export const uiZoom = () => current;

const DEFAULT_VIEWPORT = 'initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';

/** Draws the whole app at the chosen size, kept for this device only. */
export function applyScreenSize(choice: ScreenSize = readScreenSize()) {
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="viewport"]');
  if (touchDevice()) {
    current = 1;
    const sides = screenSides();
    const w = pageWidthFor(choice, isPhoneLayout(), sides);
    meta?.setAttribute('content', w ? `width=${w}, user-scalable=no, viewport-fit=cover` : `width=device-width, ${DEFAULT_VIEWPORT}`);
  } else {
    current = zoomFor(choice, window.innerWidth);
  }
  root.style.setProperty('zoom', current === 1 ? '' : String(current));
  root.style.setProperty('--ui-zoom', String(current));
}

export function setScreenSize(choice: ScreenSize) {
  write(KEY, choice);
  applyScreenSize(choice);
}

/** Changing the layout reloads the page, which picks it at start. */
export function setLayout(choice: Layout) {
  write(LAYOUT_KEY, choice);
  window.location.reload();
}

/** Starts sizing and keeps it right when the screen turns or changes. */
export function startScreenSize() {
  applyScreenSize();
  window.matchMedia('(orientation: landscape)').addEventListener('change', () => applyScreenSize());
  window.addEventListener('resize', () => {
    if (!touchDevice()) applyScreenSize();
  });
}

/** Drag positions arrive in screen pixels; on a zoomed page they are divided back so items stay under the finger. */
export const zoomModifier: Modifier = ({ transform }) => {
  const z = current;
  return z === 1 ? transform : { ...transform, x: transform.x / z, y: transform.y / z };
};

/** The same for a drag overlay, which is also placed at the item's screen position. */
export const overlayZoomModifier: Modifier = ({ transform, activeNodeRect }) => {
  const z = current;
  if (z === 1 || !activeNodeRect) return transform;
  return { ...transform, x: (activeNodeRect.left + transform.x) / z - activeNodeRect.left, y: (activeNodeRect.top + transform.y) / z - activeNodeRect.top };
};
