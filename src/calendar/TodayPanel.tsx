import { DayNote } from '../school/DayNote';
import { addDays, format, isSameDay } from 'date-fns';
import { Fragment, useState, type MouseEvent } from 'react';
import { EventSheet, type SheetTarget } from './EventSheet';
import type { CalEvent } from './types';
import { WeekStrip } from '../components/WeekStrip';
import { dayKey } from '../date/dayKey';
import { useCalendarData } from './CalendarContext';
import { CalendarStatusLine } from './CalendarStatusLine';
import { eventsOn } from './dates';
import { EventItem } from './EventItem';

/** Today's events, then tomorrow's, beside the children's routines. */
export function TodayPanel({ now, selected, onSelect }: { now: Date; selected: Date; onSelect: (d: Date) => void }) {
  const cal = useCalendarData();
  const [sheet, setSheet] = useState<SheetTarget | null>(null);
  if (!cal.configured) return null;
  const canAdd = cal.calendars.some((c) => c.writable);
  const open = (e: CalEvent) => setSheet({ kind: 'edit', event: e });
  // Tapping an empty part of a day's section adds an event on that day.
  const addOn = (day: string) => (ev: MouseEvent) => {
    if ((ev.target as HTMLElement).closest('button, a, input, .event')) return;
    if (canAdd) setSheet({ kind: 'new', day });
  };
  const today = dayKey(selected);
  const tomorrow = dayKey(addDays(selected, 1));
  const isToday = isSameDay(selected, now);
  // Today: finished events go; what is on now is marked, then a "Now" line before what is still to come.
  const all = eventsOn(cal.events, today);
  const t = now.getTime();
  const todays = isToday ? all.filter((e) => e.allDay || (e.end ?? 0) > t) : all;
  const isNow = (e: CalEvent) => isToday && !e.allDay && (e.start ?? 0) <= t && (e.end ?? 0) > t;
  const firstLater = isToday ? todays.findIndex((e) => !e.allDay && (e.start ?? 0) > t) : -1;
  const tomorrows = eventsOn(cal.events, tomorrow);

  return (
    <aside className="today-panel" aria-label="Today’s events">
      <WeekStrip selected={selected} today={now} onSelect={onSelect} withControls={false} />
      <div className={`panel-day ${canAdd ? 'panel-day--add' : ''}`} onClick={addOn(today)}>
        <h2>{isToday ? 'Today' : format(selected, 'EEEE d')}<DayNote day={today} holidays /></h2>
        {todays.length ? (
          <ul className="events">
            {todays.map((e, i) => (
              <Fragment key={e.id}>
                {i === firstLater && <li className="now-line" aria-label={`Now, ${format(now, 'h:mm a')}`}><span>Now · {format(now, 'h:mm a').toLowerCase()}</span></li>}
                <EventItem event={e} day={today} plain onEdit={open} current={isNow(e)} />
              </Fragment>
            ))}
          </ul>
        ) : (
          <p className="hint">{isToday && all.length ? 'Nothing else today.' : 'Nothing on the calendar.'}</p>
        )}
        {canAdd && <button type="button" className="panel-add" onClick={() => setSheet({ kind: 'new', day: today })}>+ Add an event</button>}
      </div>
      <div className={`panel-day panel-day--grow ${canAdd ? 'panel-day--add' : ''}`} onClick={addOn(tomorrow)}>
        <h3>{isToday ? 'Tomorrow' : format(addDays(selected, 1), 'EEEE d')}</h3>
        {tomorrows.length ? (
          <ul className="events">{tomorrows.map((e) => <EventItem key={e.id} event={e} day={tomorrow} compact plain onEdit={open} />)}</ul>
        ) : (
          <p className="hint">Nothing yet.</p>
        )}
        {canAdd && <button type="button" className="panel-add" onClick={() => setSheet({ kind: 'new', day: tomorrow })}>+ Add an event</button>}
      </div>
      <CalendarStatusLine now={now} />
      {sheet && <EventSheet target={sheet} onClose={() => setSheet(null)} />}
    </aside>
  );
}
