import type { TimeOfDay } from './types';

export const TIME_LABELS: Record<TimeOfDay, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
};

/** Hours (local) at which the afternoon and evening routines take over. */
export const DEFAULT_BOUNDS = { afternoon: 12, evening: 17 };

/** The home screen shows the afternoon lists from 4 pm (between the morning list and then, no list). */
export const AFTERNOON_SHOWN_FROM = 16;

/** Whether the home screen shows the routine lists at this time. */
export function listsShownAt(tod: TimeOfDay, date: Date): boolean {
  return !(tod === 'afternoon' && date.getHours() < AFTERNOON_SHOWN_FROM);
}

/**
 * The routine for this time. `morningEnds` ("HH:mm", e.g. an hour after leaving for school) ends the
 * morning list early, so an unfinished list does not stay up all morning.
 */
export function timeOfDayAt(date: Date, bounds = DEFAULT_BOUNDS, morningEnds?: string): TimeOfDay {
  const h = date.getHours();
  if (morningEnds) {
    const [eh, em] = morningEnds.split(':').map(Number);
    if (h < bounds.afternoon && h * 60 + date.getMinutes() >= eh * 60 + em) return 'afternoon';
  }
  if (h < bounds.afternoon) return 'morning';
  if (h < bounds.evening) return 'afternoon';
  return 'evening';
}

/** Routine document id for a person and time of day: p_ava + morning -> r_ava_morning. */
export function routineId(personId: string, tod: TimeOfDay): string {
  return `r_${personId.replace(/^p_/, '')}_${tod}`;
}
