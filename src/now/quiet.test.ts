import { describe, expect, it } from 'vitest';
import { timeOfDayAt } from '../data/timeOfDay';
import { DEFAULT_SCHOOL, morningEndsAt } from './school';
import { nextForMaps } from './LeaveContext';
import type { CalEvent } from '../calendar/types';

const at = (d: string, h: number, m = 0) => { const x = new Date(`${d}T00:00:00`); x.setHours(h, m); return x; };

describe('morning list ends after school drop-off', () => {
  it('an hour after leaving on a school day', () => {
    const mon = at('2026-12-07', 9, 5);
    expect(morningEndsAt(mon, DEFAULT_SCHOOL)).toBe('09:10');
    expect(timeOfDayAt(mon, undefined, morningEndsAt(mon, DEFAULT_SCHOOL))).toBe('morning');
    const later = at('2026-12-07', 9, 50);
    expect(timeOfDayAt(later, undefined, morningEndsAt(later, DEFAULT_SCHOOL))).toBe('afternoon');
  });
  it('stays morning until noon with no school', () => {
    const sat = at('2026-12-12', 10, 30);
    expect(morningEndsAt(sat, DEFAULT_SCHOOL)).toBeUndefined();
    expect(timeOfDayAt(sat, undefined, morningEndsAt(sat, DEFAULT_SCHOOL))).toBe('morning');
  });
});

describe('which event Maps is asked about', () => {
  const now = at('2026-12-07', 10);
  const ev = (id: string, h: number, location = 'Pool'): CalEvent => ({ id, eventId: id, calendarId: 'c', title: id, location, creator: '', allDay: false, start: at('2026-12-07', h).getTime(), end: at('2026-12-07', h + 1).getTime() });
  const s = { on: true, home: 'Home', buffer: 5 };
  it('the next one later today with a place and no travel set by hand', () => {
    expect(nextForMaps([ev('past', 9), ev('b', 15), ev('a', 13)], now, {}, s)?.id).toBe('a');
    expect(nextForMaps([ev('a', 13), ev('b', 15)], now, { a: 20 }, s)?.id).toBe('b');
    expect(nextForMaps([ev('a', 13, '')], now, {}, s)).toBeUndefined();
  });
});
