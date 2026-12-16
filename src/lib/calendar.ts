import {ADDRESS,addDays,santiagoNow} from '@/lib/academy';
import {toIso} from '@/lib/seats';

const ZONE='America/Santiago';
const PLACE=`Queendom Academy, ${ADDRESS}, Concepción, Chile`;

type Seat={classId:string;date:Date;class:{title:string;startTime:string;endTime:string;teacher:{name:string}}};
export type CalendarReservation={id:string;studentName:string;reservationStatus:string;seats:Seat[]};
type Event={classId:string;date:string;start:string;end:string;title:string;details:string};

// Clases que todavía no terminan, en orden. Una reserva anulada no tiene ninguna.
export function calendarEvents(r:CalendarReservation):Event[]{
 if(r.reservationStatus!=='CONFIRMED')return [];
 const now=santiagoNow();
 return r.seats.map(s=>({classId:s.classId,date:toIso(s.date),start:s.class.startTime,end:s.class.endTime,title:`${s.class.title} · Queendom Academy`,details:`Reserva de ${r.studentName}. Profe ${s.class.teacher.name}.`}))
  .filter(e=>e.date>now.date||(e.date===now.date&&e.end>now.time))
  .sort((a,b)=>`${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));
}

const compact=(date:string,time:string)=>`${date.replace(/-/g,'')}T${time.replace(':','')}00`;

// Google agrega un evento por enlace: las semanas seguidas de un mismo curso van juntas como evento semanal.
export function googleLinks(events:Event[]){
 const runs:{first:Event;count:number}[]=[];
 for(const e of events){
  const run=runs.find(x=>x.first.classId===e.classId&&addDays(x.first.date,x.count*7)===e.date);
  if(run)run.count++;else runs.push({first:e,count:1});
 }
 return runs.map(({first:e,count})=>{
  const q=new URLSearchParams({action:'TEMPLATE',text:e.title,dates:`${compact(e.date,e.start)}/${compact(e.date,e.end)}`,ctz:ZONE,location:PLACE,details:e.details});
  if(count>1)q.set('recur',`RRULE:FREQ=WEEKLY;COUNT=${count}`);
  return {date:e.date,count,start:e.start,url:`https://calendar.google.com/calendar/render?${q}`};
 });
}

// Pasa una hora de Chile a UTC, considerando el horario de verano de esa fecha.
function toUtc(date:string,time:string){
 const local=Date.parse(`${date}T${time}:00Z`);
 const format=new Intl.DateTimeFormat('sv-SE',{timeZone:ZONE,dateStyle:'short',timeStyle:'short'});
 const offset=(at:number)=>Date.parse(`${format.format(at).replace(' ','T')}:00Z`)-at;
 return new Date(local-offset(local-offset(local)));
}
const stamp=(d:Date)=>d.toISOString().replace(/[-:]|\.\d{3}/g,'');
const escape=(v:string)=>v.replace(/[\\;,]/g,c=>`\\${c}`).replace(/\r?\n/g,'\\n');
// El formato iCalendar limita cada línea a 75 bytes.
function fold(line:string){
 const out:string[]=[];
 let part='';
 for(const ch of line){
  if(Buffer.byteLength(part+ch)>74){out.push(part);part='';}
  part+=ch;
 }
 return [...out,part].join('\r\n ');
}

export function calendarFile(r:CalendarReservation){
 const now=stamp(new Date());
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Queendom Academy//Reservas//ES','CALSCALE:GREGORIAN','METHOD:PUBLISH',
  ...calendarEvents(r).flatMap(e=>['BEGIN:VEVENT',`UID:${r.id}-${e.classId}-${e.date}@queendom-academy`,`DTSTAMP:${now}`,`DTSTART:${stamp(toUtc(e.date,e.start))}`,`DTEND:${stamp(toUtc(e.date,e.end))}`,`SUMMARY:${escape(e.title)}`,`LOCATION:${escape(PLACE)}`,`DESCRIPTION:${escape(e.details)}`,'END:VEVENT']),
  'END:VCALENDAR',''].map(fold).join('\r\n');
}
