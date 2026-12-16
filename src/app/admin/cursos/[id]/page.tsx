import {notFound} from 'next/navigation';
import {prisma} from '@/lib/prisma';
import {requireAdmin} from '@/lib/admin-auth';
import {dateLabel,santiagoNow,upcomingDates} from '@/lib/academy';
import {toIso} from '@/lib/seats';
import {setClosed} from '../../actions';
import {CourseForm,DeleteCourse} from '../../forms';

export const dynamic='force-dynamic';
export const metadata={title:'Curso | Queendom Academy',robots:{index:false,follow:false}};

export default async function Course({params}:{params:Promise<{id:string}>}){
 await requireAdmin();
 const {id}=await params;
 const [c,teachers]=await Promise.all([
  prisma.class.findUnique({where:{id},include:{teacher:true,seats:{include:{reservation:{include:{user:{select:{firstName:true,lastName:true}}}}}}}}),
  prisma.teacher.findMany({select:{id:true,name:true},orderBy:{name:'asc'}}),
 ]);
 if(!c)notFound();
 const today=santiagoNow().date;
 const active=c.seats.filter(s=>s.reservation.reservationStatus==='CONFIRMED').sort((a,b)=>a.reservation.studentName.localeCompare(b.reservation.studentName,'es'));
 const dates=[...new Set([...upcomingDates(c),...active.map(s=>toIso(s.date))])].sort();
 const people=new Set(active.filter(s=>toIso(s.date)>=today).map(s=>s.reservationId)).size;
 const list=(d:string)=>{
  const rows=active.filter(s=>toIso(s.date)===d);
  return <section key={d}><h3 className="admin-date">{dateLabel(d)} · {rows.length} de {c.capacity} inscritos</h3>
   {rows.length?<div className="ranking-scroll"><table className="ranking wide"><thead><tr><th>Alumno/a</th><th>Contacto</th><th>Plan</th><th>Pago</th><th></th></tr></thead><tbody>{rows.map(({reservation:r})=><tr key={r.id}><td>{r.studentName}{r.bookedAs==='GUARDIAN'&&r.user&&<><br/>Apoderado/a: {r.user.firstName} {r.user.lastName}</>}</td><td>{r.studentEmail}<br/>{r.studentPhone}</td><td>{r.planName}</td><td>{r.paymentStatus==='PAID'?'Confirmado':'Pendiente'}</td><td><a className="text-link" href={`/admin/reservas/${r.id}`}>Cambiar o cancelar</a></td></tr>)}</tbody></table></div>:<p className="admin-note">Sin inscritos en esta fecha.</p>}
  </section>;
 };
 const past=dates.filter(d=>d<today).reverse();

 return <main className="wrap simple-page">
  <a href="/admin" className="text-link">Volver a la gestión</a>
  <h1>{c.title.toUpperCase()}</h1>
  <p className="admin-note">{c.date?`${c.day} ${dateLabel(toIso(c.date))}`:`Todos los ${c.day.toLowerCase()}${/s$/.test(c.day)?'':'s'}`} · {c.startTime}–{c.endTime} · Profe {c.teacher.name} · {c.isClosed?'Inscripciones cerradas':'Inscripciones abiertas'}</p>
  <form action={setClosed.bind(null,c.id,!c.isClosed)}><button className="button outline">{c.isClosed?'Abrir inscripciones':'Cerrar inscripciones'}</button></form>

  <h2 className="admin-heading">Inscritos</h2>
  <p className="admin-note">{people} {people===1?'reserva activa':'reservas activas'} desde hoy.</p>
  {dates.filter(d=>d>=today).map(list)}
  {past.length>0&&<details><summary>Fechas anteriores ({past.length})</summary>{past.map(list)}</details>}

  <h2 className="admin-heading">Datos del curso</h2>
  <div className="panel"><CourseForm course={{id:c.id,title:c.title,description:c.description,teacherId:c.teacherId,day:c.day,date:c.date?toIso(c.date):null,startTime:c.startTime,endTime:c.endTime,capacity:c.capacity,closed:c.isClosed}} teachers={teachers} today={today}/></div>
  {c.seats.length===0&&<div className="panel"><DeleteCourse id={c.id}/></div>}
 </main>;
}
