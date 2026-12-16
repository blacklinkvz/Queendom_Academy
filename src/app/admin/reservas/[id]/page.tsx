import {notFound} from 'next/navigation';
import {prisma} from '@/lib/prisma';
import {requireAdmin} from '@/lib/admin-auth';
import {DAYS,MANAGED_DATES,clp,dateLabel,santiagoNow,upcomingDates} from '@/lib/academy';
import {loadTaken,toIso} from '@/lib/seats';
import {formatRut} from '@/lib/account';
import {longDate} from '@/lib/content';
import {setPaid} from '../../actions';
import {CancelReservation,MoveForm,Target} from '../../forms';

export const dynamic='force-dynamic';
export const metadata={title:'Reserva | Queendom Academy',robots:{index:false,follow:false}};

export default async function Reservation({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{cambio?:string}>}){
 await requireAdmin();
 const {id}=await params;
 const {cambio}=await searchParams;
 const [r,classes,taken]=await Promise.all([
  prisma.reservation.findUnique({where:{id},include:{user:true,terms:true,seats:{include:{class:{include:{teacher:true}}},orderBy:{date:'asc'}}}}),
  prisma.class.findMany({include:{teacher:true},orderBy:{startTime:'asc'}}),
  loadTaken(),
 ]);
 if(!r)notFound();
 const today=santiagoNow().date;
 const active=r.reservationStatus==='CONFIRMED';
 const paid=r.paymentStatus==='PAID';
 const groups=[...new Map(r.seats.map(s=>[s.classId,s.class])).values()].map(c=>({c,dates:r.seats.filter(s=>s.classId===c.id).map(s=>toIso(s.date))}));
 const targets:Target[]=classes.sort((a,b)=>DAYS.indexOf(a.day)-DAYS.indexOf(b.day))
  .map(c=>({id:c.id,label:`${c.day} ${c.startTime} · ${c.title} · Profe ${c.teacher.name}${c.date?' · fecha única':''}${c.isClosed?' · cerrado':''}`,capacity:c.capacity,single:c.date!==null,dates:upcomingDates(c,MANAGED_DATES)}))
  .filter(t=>t.dates.length>0);

 return <main className="wrap simple-page">
  <a href="/admin" className="text-link">Volver a la gestión</a>
  <h1>RESERVA</h1>
  {cambio&&active&&<p className="success" role="status">Reserva cambiada. Avisa al alumno: el sistema no envía mensajes.</p>}
  <div className="panel active-booking">
   <h2>{r.studentName}</h2>
   <p>{r.studentEmail} · {r.studentPhone}</p>
   {r.user&&<p>{r.bookedAs==='GUARDIAN'?'Reservado por su apoderado/a':'Reservado por el alumno/a'}: <a className="text-link" href={`/admin/usuarios/${r.user.id}`}>{r.user.firstName} {r.user.lastName}</a> · RUT {formatRut(r.user.rut)}</p>}
   <p>{r.planName}{r.enrollment?' + matrícula':''} · {clp(r.amountClp)}</p>
   <p>{active?'Reserva activa':'Reserva cancelada'} · Pago {paid?'confirmado':'pendiente'}</p>
   <ul>{groups.map(({c,dates})=><li key={c.id}><a className="text-link" href={`/admin/cursos/${c.id}`}>{c.day} {c.startTime} · {c.title}</a><br/>{dates.map(dateLabel).join(', ')}</li>)}</ul>
   <p>{r.terms?<>Aceptó los <a className="text-link" href={`/admin/terminos?version=${r.terms.id}`}>términos y condiciones</a> el {longDate(r.createdAt)}</>:'No había términos publicados al reservar.'}</p>
   <p>Código</p><pre>{r.id}</pre>
   {active&&<form action={setPaid.bind(null,r.id,!paid)}><button className="button outline">{paid?'Marcar pago pendiente':'Confirmar pago'}</button></form>}
  </div>

  {active&&<>
   <h2 className="admin-heading">Cambiar a otro curso o fecha</h2>
   <p className="admin-note">El plan y el total no cambian. También puedes elegir cursos cerrados al público.</p>
   {groups.map(({c,dates})=><div className="panel" key={`${c.id}|${dates.join()}`}><h3>{c.day} {c.startTime} · {c.title}</h3><MoveForm reservationId={r.id} fromClassId={c.id} seats={dates} upcoming={dates.filter(d=>d>=today).length} targets={targets} taken={taken}/></div>)}
   <h2 className="admin-heading">Cancelar</h2>
   <div className="panel"><CancelReservation id={r.id} paid={paid}/></div>
  </>}
 </main>;
}
