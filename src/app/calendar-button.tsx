import {dateLabel,dayOf} from '@/lib/academy';
import {CalendarReservation,calendarEvents,googleLinks} from '@/lib/calendar';
import Icon from './icon-set';

export default function CalendarButton({reservation}:{reservation:CalendarReservation}){
 const events=calendarEvents(reservation);
 if(!events.length)return null;
 const links=googleLinks(events);
 return <details className="calendar">
  <summary className="button outline"><Icon name="calendar" size={18}/> Agregar a mi calendario</summary>
  <ul>
   {links.map(l=><li key={l.url}><a className="text-link" href={l.url} target="_blank" rel="noreferrer">Google Calendar{links.length>1?` · ${dayOf(l.date)} ${l.start}, ${l.count>1?`${l.count} clases desde el `:''}${dateLabel(l.date)}`:''}</a></li>)}
   <li><a className="text-link" href={`/api/calendario/${reservation.id}`}>iPhone, Outlook u otro calendario</a></li>
  </ul>
  <small>Si tu reserva cambia, actualiza tu calendario: no se modifica solo.</small>
 </details>;
}
