import { describe, expect, it } from 'vitest';
import { bringItems, packSteps, takeSteps } from './bring';
import type { CalEvent } from './types';

const swim: CalEvent = { id: 's|1', eventId: 'swim1', calendarId: 'c', title: 'Swimming', location: '', creator: '', allDay: false,
  start: new Date(2026, 11, 29, 16).getTime(), end: new Date(2026, 11, 29, 17).getTime() };

describe('packing for events', () => {
  const ctx = (who: string[]) => ({ events: [swim], bring: { swim1: 'togs, towel , goggles' }, whoFor: () => who });
  it('splits the bring list', () => expect(bringItems('togs, towel , goggles,')).toEqual(['togs', 'towel', 'goggles']));
  it('packs the night before, for the people it is for', () => {
    const mon = new Date(2026, 11, 28, 19);
    expect(packSteps(ctx(['p_astrid']), mon, 'p_astrid').map((s) => s.title)).toEqual(['Pack for Swimming: togs, towel, goggles']);
    expect(packSteps(ctx(['p_astrid']), mon, 'p_ethan')).toEqual([]);
    expect(packSteps(ctx([]), mon, 'p_ethan')).toHaveLength(1);
  });
  it('takes it that morning', () => {
    expect(takeSteps(ctx([]), new Date(2026, 11, 29, 7), 'p_ethan').map((s) => s.title)).toEqual(['Take for Swimming: togs, towel, goggles']);
    expect(takeSteps(ctx([]), new Date(2026, 11, 28, 7), 'p_ethan')).toEqual([]);
  });
});
