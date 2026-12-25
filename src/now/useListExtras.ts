import { packSteps, takeSteps } from '../calendar/bring';
import { useCalendarData } from '../calendar/CalendarContext';
import type { Person, Step, TimeOfDay } from '../data/types';
import { isAllDay } from '../data/timeOfDay';
import { useWeather } from '../weather/WeatherContext';

/**
 * Steps added to a list today, after its own steps:
 * children's mornings get the weather's (hat, water bottle, sunscreen, raincoat) and "Take for …";
 * their evenings get "Pack for …" for tomorrow; adults' all-day lists get both packing steps.
 */
export function useListExtras(person: Person, tod: TimeOfDay, now: Date): Step[] {
  return useExtrasFor()(person, tod, now);
}

/** The same, as a function for screens that go through several people. */
export function useExtrasFor() {
  const weather = useWeather();
  const cal = useCalendarData();
  const ctx = { events: cal.configured ? cal.events : [], bring: cal.bring ?? {}, whoFor: cal.whoFor };
  return (person: Person, tod: TimeOfDay, now: Date) => listExtras(person, tod, now, weather.steps, ctx);
}

export function listExtras(person: Person, tod: TimeOfDay, now: Date, weatherSteps: Step[], ctx: Parameters<typeof packSteps>[0]): Step[] {
  if (isAllDay(person)) return [...takeSteps(ctx, now, person.id), ...packSteps(ctx, now, person.id)];
  if (person.role !== 'child') return [];
  if (tod === 'morning') return [...weatherSteps, ...takeSteps(ctx, now, person.id)];
  if (tod === 'evening') return packSteps(ctx, now, person.id);
  return [];
}
