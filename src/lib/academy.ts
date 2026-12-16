// Datos y cálculos compartidos entre el servidor y el navegador.
export const DAYS=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
export const ENROLLMENT_CLP=10000;
export const DATES_OFFERED=4; // fechas que ve el público
export const MANAGED_DATES=8; // fechas a las que el panel puede mover una reserva
export const ADDRESS='Barros Arana 541, 3er piso, Galería Irazábal';
export const MAPS_URL='https://www.google.com/maps/search/?api=1&query=Barros+Arana+541+Concepci%C3%B3n+Chile';
export const EMAIL='academiaqueendom@gmail.com';
export const INSTAGRAM='queendom.academy';

export type PlanView={id:string;name:string;classes:number;slots:number;priceClp:number};
export type ClassView={id:string;title:string;description:string;day:string;startTime:string;minutes:number;capacity:number;closed:boolean;single:boolean;teacher:{id:string;name:string;color:string};dates:string[]};
// Cupos ocupados por `${classId}|${fecha}`.
export type Taken=Record<string,number>;

export const clp=(n:number)=>`$${String(n).replace(/\B(?=(\d{3})+$)/g,'.')}`;
export const weeksOf=(p:{classes:number;slots:number})=>Math.max(1,Math.round(p.classes/p.slots));

const MONTHS=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
export const dateLabel=(iso:string)=>{const [,m,d]=iso.split('-').map(Number);return `${d} de ${MONTHS[m-1]}`;};
export function addDays(iso:string,days:number){
 const d=new Date(`${iso}T00:00:00Z`);
 d.setUTCDate(d.getUTCDate()+days);
 return d.toISOString().slice(0,10);
}
export const weeklyDates=(start:string,weeks:number)=>Array.from({length:weeks},(_,i)=>addDays(start,i*7));

// Fecha y hora actuales en Chile, sin importar la zona horaria del servidor.
export function santiagoNow(){
 const [date,time]=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Santiago',dateStyle:'short',timeStyle:'short'}).format(new Date()).split(' ');
 return {date,time};
}
const weekdayIndex=(iso:string)=>(new Date(`${iso}T00:00:00Z`).getUTCDay()+6)%7;
export const dayOf=(iso:string)=>DAYS[weekdayIndex(iso)];
// Próximas fechas de un curso; la de hoy solo cuenta si todavía no empieza. Los de fecha única tienen una o ninguna.
export function upcomingDates(c:{day:string;startTime:string;date:Date|null},count=DATES_OFFERED){
 const now=santiagoNow();
 if(c.date){
  const d=c.date.toISOString().slice(0,10);
  return d>now.date||(d===now.date&&now.time<c.startTime)?[d]:[];
 }
 const target=DAYS.indexOf(c.day);
 if(target<0)return [];
 let delta=(target-weekdayIndex(now.date)+7)%7;
 if(delta===0&&now.time>=c.startTime)delta=7;
 return weeklyDates(addDays(now.date,delta),count);
}

// Cupos libres si se empieza en `start`: manda la semana más ocupada.
export const seatsLeft=(c:{id:string;capacity:number},start:string,weeks:number,taken:Taken)=>
 Math.max(0,Math.min(...weeklyDates(start,weeks).map(d=>c.capacity-(taken[`${c.id}|${d}`]??0))));
