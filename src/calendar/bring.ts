import { addDays } from 'date-fns';
import type { Step } from '../data/types';
import { dayKey } from '../date/dayKey';
import { extrasKey } from '../now/upNext';
import { eventsOn } from './dates';
import type { CalEvent } from './types';

/** "togs, towel, goggles" → ["togs", "towel", "goggles"]. */
export const bringItems = (text: string | undefined) => (text ?? '').split(/[,\n]/).map((s) => s.trim()).filter(Boolean);

interface Ctx {
  events: CalEvent[];
  /** Bring lists by extrasKey (a repeating event shares one). */
  bring: Record<string, string>;
  whoFor: (e: CalEvent) => string[];
}

const forPerson = (c: Ctx, e: CalEvent, personId: string) => {
  const who = c.whoFor(e);
  return who.length === 0 || who.includes(personId);
};

function stepsFor(c: Ctx, day: string, personId: string, kind: 'pack' | 'take'): Step[] {
  return eventsOn(c.events, day).flatMap((e) => {
    const items = bringItems(c.bring[extrasKey(e)]);
    if (!items.length || !forPerson(c, e, personId)) return [];
    const title = `${kind === 'pack' ? 'Pack' : 'Take'} for ${e.title}: ${items.join(', ')}`;
    return [{ id: `${kind}_${extrasKey(e)}_${day}`.slice(0, 180), title, image: 'emoji:🎒', stars: 0 }];
  });
}

/** The night before: "Pack for Swimming: togs, towel, goggles" for the people tomorrow's event is for (everyone when unassigned). */
export const packSteps = (c: Ctx, now: Date, personId: string) => stepsFor(c, dayKey(addDays(now, 1)), personId, 'pack');
/** The same morning: "Take for Swimming: togs, towel, goggles". */
export const takeSteps = (c: Ctx, now: Date, personId: string) => stepsFor(c, dayKey(now), personId, 'take');
