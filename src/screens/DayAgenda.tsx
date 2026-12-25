import { format, isSameDay } from 'date-fns';
import { useState } from 'react';
import { useCalendarData } from '../calendar/CalendarContext';
import { eventsOn } from '../calendar/dates';
import { EventItem } from '../calendar/EventItem';
import { EventSheet, type SheetTarget } from '../calendar/EventSheet';
import { seedFor } from '../components/ChildColumn';
import { Avatar } from '../components/Avatar';
import { ChildStep } from '../components/ChildStep';
import { WeekStrip } from '../components/WeekStrip';
import { dayDocId, dayKey } from '../date/dayKey';
import { PARENT_COLOUR, useFamilyInfo } from '../data/FamilyInfo';
import { useStore } from '../data/StoreContext';
import { routineId, isAllDay, listLabel } from '../data/timeOfDay';
import { TIMES_OF_DAY, type Person } from '../data/types';
import { useDocs } from '../data/useDocs';
import { useRoutineSet } from '../data/useRoutineSet';
import { choreStarDelta, doneOn, overdue, showsOn, tick, untick, type Chore } from '../lists/chores';
import { starChange } from '../lists/stars';
import { DEFAULT_SCHOOL, forSchoolDay, type SchoolSettings } from '../now/school';
import { isSchoolDay } from '../school/vic';
import { useSettingsDoc } from '../now/useSettingsDoc';
import { TodaysThree } from '../lists/TodaysThree';
import { DinnerTonight } from '../meals/DinnerTonight';
import { WeatherStrip } from '../weather/WeatherStrip';
import { useWeather } from '../weather/WeatherContext';

interface AgendaItem {
  key: string;
  person: Person;
  title: string;
  image?: string;
  note: string;
  done: boolean;
  onSet?: (done: boolean) => void;
}

/**
 * One list for the whole family's day: calendar events, then everyone's routine
 * steps and chores still to do, then what is completed. Each card is tinted with
 * its person's colour and carries their initial.
 */
export function DayAgenda({ children, routinePeople, now }: { children: Person[]; routinePeople?: Person[]; now: Date }) {
  const listers = routinePeople ?? children;
  const store = useStore();
  const cal = useCalendarData();
  const { parents } = useFamilyInfo();
  const [selected, setSelected] = useState(now);
  const [sheet, setSheet] = useState<SheetTarget | null>(null);
  const today = dayKey(now);
  const key = dayKey(selected);
  const isToday = isSameDay(selected, now);

  const people: Person[] = [
    ...children,
    ...parents.map((p): Person => ({ id: p.id, name: p.name, role: 'parent', colour: PARENT_COLOUR })),
  ];
  const routines = useRoutineSet(store, listers.flatMap((c) => TIMES_OF_DAY.map((t) => seedFor(c.id, t))));
  const days = useDocs<{ doneStepIds?: string[]; starredStepIds?: string[] }>(store, listers.map((c) => ['days', dayDocId(today, c.id)]));
  const chores = useDocs<{ items?: Chore[] }>(store, people.map((p) => ['chores', p.id]));

  const school = useSettingsDoc<SchoolSettings>(store, 'school', DEFAULT_SCHOOL).value;
  const weather = useWeather();
  const items: AgendaItem[] = [];
  if (isToday) {
    for (const tod of TIMES_OF_DAY) {
      // Adults' all-day lists are their morning routine; their other times are not used.
      const lists = listers.map((c) => (isAllDay(c) && tod !== 'morning' ? [] : [
        ...forSchoolDay(routines.routines[routineId(c.id, tod)]?.steps ?? [], isSchoolDay(new Date(), school)),
        // Hat, water bottle, sunscreen or raincoat, from today's weather.
        ...(c.role === 'child' && tod === 'morning' ? weather.steps : []),
      ]));
      const longest = Math.max(0, ...lists.map((l) => l.length));
      for (let i = 0; i < longest; i++) {
        listers.forEach((c, ci) => {
          const step = lists[ci][i];
          if (!step) return;
          const rec = days.docs[`days/${dayDocId(today, c.id)}`];
          const done = rec?.doneStepIds?.includes(step.id) ?? false;
          const alreadyStarred = rec?.starredStepIds?.includes(step.id) ?? false;
          items.push({
            key: `${c.id}_${step.id}`, person: c, title: step.title, image: step.image, note: listLabel(c, tod), done,
            // Routine steps earn no stars: treats come from chores.
            onSet: (d) => void store.setStepDone(today, c.id, step.id, d, starChange({ done: d, alreadyStarred, stars: 0 })),
          });
        });
      }
    }
  }
  for (const p of people) {
    const list = chores.docs[`chores/${p.id}`]?.items ?? [];
    for (const c of list) {
      const shows = isToday ? showsOn(c, key) : c.due === key && !c.done;
      if (!shows) continue;
      const setChore = (d: boolean) => {
        void store.putDoc(['chores', p.id], {
          items: list.map((x) => (x.id === c.id ? (d ? tick(x, today) : untick(x, today)) : x)),
          updatedAt: Date.now(),
        });
        // Children earn the chore's stars (taken back on an untick); parents' chores earn none.
        const delta = p.role === 'child' ? choreStarDelta(c, d, today) : 0;
        if (delta) void store.addStars(p.id, delta);
      };
      items.push({
        key: `${p.id}_${c.id}`, person: p, title: c.title, image: c.image,
        note: overdue(c, key) ? `Chore · from ${format(new Date(`${c.due}T12:00:00`), 'EEEE')}` : 'Chore',
        done: isToday && doneOn(c, key), onSet: isToday ? setChore : undefined,
      });
    }
  }
  const todo = items.filter((i) => !i.done);
  const completed = items.filter((i) => i.done);
  const events = cal.configured ? eventsOn(cal.events, key) : [];
  const loaded = routines.loaded && days.loaded && chores.loaded;

  const card = (i: AgendaItem) => (
    <ChildStep key={i.key} step={{ id: i.key, title: i.title, image: i.image }} done={i.done} note={i.note}
      accent={i.person.colour} readOnly={!i.onSet} onSetDone={(d) => i.onSet?.(d)}
      badge={<Avatar name={i.person.name} colour={i.person.colour} image={i.person.avatar} size={48} />} />
  );

  return (
    <section className="agenda" aria-label={`The family’s ${format(selected, 'EEEE d MMMM')}`}>
      {isToday && <WeatherStrip />}
      {isToday && <DinnerTonight now={now} />}
      {isToday && <TodaysThree />}
      <WeekStrip selected={selected} today={now} onSelect={setSelected} />

      {cal.configured && (
        <>
          <div className="agenda-heading-row">
            <h2 className="agenda-heading">Calendar</h2>
            <button type="button" className="pill" onClick={() => setSheet({ kind: 'new', day: key })}>+ Event</button>
          </div>
          {events.length ? (
            <ul className="events">
              {events.map((e) => <EventItem key={e.id} event={e} day={key} onEdit={(ev) => setSheet({ kind: 'edit', event: ev })} />)}
            </ul>
          ) : (
            <p className="hint">Nothing on the calendar.</p>
          )}
        </>
      )}

      {sheet && <EventSheet target={sheet} onClose={() => setSheet(null)} />}
      {!loaded ? <p className="hint">Loading…</p> : (
        <>
          <h2 className="agenda-heading">{isToday ? 'To do' : 'Chores due'}</h2>
          {todo.length ? <ol className="steps">{todo.map(card)}</ol> : <p className="hint">{isToday ? 'All done.' : 'Nothing due.'}</p>}
          {completed.length > 0 && (
            <>
              <h2 className="agenda-heading">Completed</h2>
              <ol className="steps">{completed.map(card)}</ol>
            </>
          )}
        </>
      )}
    </section>
  );
}
