import type { Modifier } from '@dnd-kit/core';

/** How big everything is drawn on this device. "auto" makes big screens (22" and up) smaller so more fits. */
export type ScreenSize = 'auto' | '1' | '0.9' | '0.8' | '0.7' | '0.6';

export const SCREEN_SIZES: { value: ScreenSize; label: string }[] = [
  { value: 'auto', label: 'Automatic' },
  { value: '1', label: '100%' },
  { value: '0.9', label: '90%' },
  { value: '0.8', label: '80%' },
  { value: '0.7', label: '70%' },
  { value: '0.6', label: '60%' },
];

const KEY = 'fwc:screenSize';
/** Screens at least this wide (CSS px) count as big. */
export const BIG_SCREEN = 1700;
export const AUTO_BIG = 0.75;

export function zoomFor(choice: ScreenSize, width: number): number {
  if (choice === 'auto') return width >= BIG_SCREEN ? AUTO_BIG : 1;
  return Number(choice);
}

export function readScreenSize(): ScreenSize {
  try {
    const v = window.localStorage.getItem(KEY) as ScreenSize | null;
    return v && SCREEN_SIZES.some((s) => s.value === v) ? v : 'auto';
  } catch {
    return 'auto';
  }
}

let current = 1;
/** The zoom in use now (1 = full size). */
export const uiZoom = () => current;

/** Draws the whole app at the chosen size (CSS zoom on the page), kept for this device only. */
export function applyScreenSize(choice: ScreenSize = readScreenSize()) {
  current = zoomFor(choice, window.innerWidth);
  const root = document.documentElement;
  root.style.setProperty('zoom', current === 1 ? '' : String(current));
  root.style.setProperty('--ui-zoom', String(current));
}

export function setScreenSize(choice: ScreenSize) {
  try {
    window.localStorage.setItem(KEY, choice);
  } catch {
    /* storage blocked: the choice lasts until the page reloads */
  }
  applyScreenSize(choice);
}

/** Starts sizing and keeps it right when the window changes size (rotation, a new screen). */
export function startScreenSize() {
  applyScreenSize();
  window.addEventListener('resize', () => applyScreenSize());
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
