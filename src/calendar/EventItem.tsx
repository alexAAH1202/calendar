import type { CSSProperties } from 'react';
import { format } from 'date-fns';
import { Avatar } from '../components/Avatar';
import { useLeaveFor } from '../now/LeaveContext';
import { useCalendarData } from './CalendarContext';
import { timeLabel } from './dates';
import type { CalEvent } from './types';

/** One event: calendar colour stripe plus its name in words, so colour is never the only cue. */
export function EventItem({ event, day, compact = false, plain = false, current = false, onEdit }: {
  event: CalEvent;
  day: string;
  compact?: boolean;
  /** Home screen: just the title, time and leave time (no calendar, who, added by or place line). */
  plain?: boolean;
  /** Happening right now (home screen): a stronger edge and a "Now" label. */
  current?: boolean;
  /** Parent devices: tapping the event opens it for changes. */
  onEdit?: (e: CalEvent) => void;
}) {
  const cal = useCalendarData();
  const c = cal.calendarFor(event);
  const by = cal.addedBy(event);
  // When to leave: travel set by hand, or Google Maps for the next event today. Just the time, no countdown.
  const travel = useLeaveFor()(event);
  const leaveAt = travel ? format(event.start! - travel.minutes * 60_000, 'h:mm a').toLowerCase() : '';
  // Who it is for: their badges (and their names in words), else the calendar's own badge.
  const forPeople = cal.whoFor(event).map((id) => cal.lanePeople.find((p) => p.id === id)).filter((p): p is NonNullable<typeof p> => !!p);
  const forNames = forPeople.map((p) => p.name).join(', ');
  return (
    <li className={`event ${compact ? 'event--compact' : ''} ${onEdit ? 'event--editable' : ''} ${current ? 'event--now' : ''}`} style={{ '--cal': c?.colour ?? '#9aa7b1' } as CSSProperties}>
      {onEdit && (
        <button type="button" className="event-hit" aria-label={`Open ${event.title}, ${timeLabel(event, day)}`} onClick={() => onEdit(event)} />
      )}
      <span className="event-text">
        <span className="event-title">{current && <span className="now-badge">Now</span>}{event.title}</span>
        <span className="event-time">{timeLabel(event, day)}{compact && !plain && forNames ? ` · ${forNames}` : ''}</span>
        {travel && (
          <span className="event-leave">🚗 Leave {leaveAt}{compact || plain ? '' : ` · ${travel.label}`}</span>
        )}
        {!compact && !plain && (
          <span className="event-meta">
            {c?.label}
            {forNames ? ` · for ${forNames}` : ''}
            {by ? ` · added by ${by}` : ''}
            {event.location ? ` · ${event.location}` : ''}
          </span>
        )}
      </span>
      {!compact && (forPeople.length > 0 ? (
        <span className="event-who">
          {forPeople.slice(0, 4).map((p) => <Avatar key={p.id} name={p.name} colour={p.colour} image={p.avatar} size={40} />)}
        </span>
      ) : c && <Avatar name={by ?? c.label} colour={c.colour} size={44} />)}
    </li>
  );
}
