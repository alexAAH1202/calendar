import { describe, expect, it } from 'vitest';
import { listsShownAt, timeOfDayAt } from '../data/timeOfDay';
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
  it('ends at 10 am on days with no school', () => {
    const early = at('2026-12-12', 9, 30);
    expect(morningEndsAt(early, DEFAULT_SCHOOL)).toBe('10:00');
    expect(timeOfDayAt(early, undefined, morningEndsAt(early, DEFAULT_SCHOOL))).toBe('morning');
    const sat = at('2026-12-12', 10, 0);
    expect(timeOfDayAt(sat, undefined, morningEndsAt(sat, DEFAULT_SCHOOL))).toBe('afternoon');
  });
  it('never after 10 am, even with a late school leave time', () => {
    expect(morningEndsAt(at('2026-12-07', 8), { ...DEFAULT_SCHOOL, leaveAt: '09:30' })).toBe('10:00');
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

describe('afternoon lists on the home screen', () => {
  it('show from 4 pm only', () => {
    expect(listsShownAt('afternoon', at('2026-12-07', 15, 59))).toBe(false);
    expect(listsShownAt('afternoon', at('2026-12-07', 16, 0))).toBe(true);
    expect(listsShownAt('morning', at('2026-12-07', 7))).toBe(true);
    expect(listsShownAt('evening', at('2026-12-07', 18))).toBe(true);
  });
});

describe('adults’ lists', () => {
  it('follow the clock: afternoon from noon, evening from 6 pm', async () => {
    const { listTimeFor } = await import('../data/timeOfDay');
    expect(listTimeFor({ role: 'parent' }, 'afternoon', at('2026-12-07', 11, 0))).toBe('morning');
    expect(listTimeFor({ role: 'parent' }, 'morning', at('2026-12-07', 12, 0))).toBe('afternoon');
    expect(listTimeFor({ role: 'parent' }, 'afternoon', at('2026-12-07', 18, 0))).toBe('evening');
    expect(listTimeFor({ role: 'child' }, 'afternoon', at('2026-12-07', 11, 0))).toBe('afternoon');
  });
});
