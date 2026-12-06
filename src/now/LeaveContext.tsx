import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useCalendarData } from '../calendar/CalendarContext';
import type { CalEvent } from '../calendar/types';
import { useStore } from '../data/StoreContext';
import { DEFAULT_TRAVEL, travelFor, usesMaps, type Travel, type TravelSettings } from './travel';
import { extrasKey } from './upNext';
import { useMapsTravel } from './useMapsTravel';
import { useSettingsDoc } from './useSettingsDoc';

type LeaveFor = (e: CalEvent) => Travel | undefined;
const LeaveContext = createContext<LeaveFor>(() => undefined);

/** The next timed event that Google Maps is asked about: later today, with a place, and no travel set by hand. */
export function nextForMaps(events: CalEvent[], now: Date, manual: Record<string, number>, s: TravelSettings): CalEvent | undefined {
  const t = now.getTime();
  const end = new Date(now); end.setHours(23, 59, 59, 999);
  return events
    .filter((e) => !e.allDay && e.start! > t && e.start! <= end.getTime() && usesMaps(e, s) && manual[extrasKey(e)] === undefined)
    .sort((a, b) => a.start! - b.start!)[0];
}

/**
 * Travel times for events (set by hand, or Google Maps for the next event today), so an event can
 * say when to leave. Just the time: no countdown.
 */
export function LeaveProvider({ children }: { children: ReactNode }) {
  const cal = useCalendarData();
  const s = useSettingsDoc<TravelSettings>(useStore(), 'travel', DEFAULT_TRAVEL).value;
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  const next = cal.configured ? nextForMaps(cal.events, now, cal.travel, s) : undefined;
  const maps = useMapsTravel(next, now, s);
  const leaveFor: LeaveFor = (e) => (e.allDay ? undefined : travelFor(e, cal.travel, maps, s));
  return <LeaveContext.Provider value={leaveFor}>{children}</LeaveContext.Provider>;
}

export const useLeaveFor = () => useContext(LeaveContext);
