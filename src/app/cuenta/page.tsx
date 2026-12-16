import {prisma} from '@/lib/prisma';
import {requireUser} from '@/lib/user-auth';
import {formatRut} from '@/lib/account';
import {clp,dateLabel} from '@/lib/academy';
import {toIso} from '@/lib/seats';
import CalendarButton from '../calendar-button';
import {signOut} from './actions';
import {AccountForm} from './forms';

export const dynamic='force-dynamic';
export const metadata={title:'Mi cuenta | Queendom Academy',robots:{index:false,follow:false}};

export default async function Account(){
 const u=await requireUser('/cuenta');
 const rows=await prisma.reservation.findMany({where:{userId:u.id},include:{seats:{include:{class:{include:{teacher:true}}},orderBy:{date:'asc'}}},orderBy:{createdAt:'desc'}});
 return <main className="wrap simple-page">
  <div className="section-intro"><a href="/" className="text-link">Volver a Queendom Academy</a><form action={signOut}><button className="button outline">Cerrar sesión</button></form></div>
  <h1>MI CUENTA</h1>
  <p className="admin-note">{u.firstName} {u.lastName} · RUT {formatRut(u.rut)}</p>

  <h2 className="admin-heading">Mis reservas</h2>
  {rows.length?rows.map(r=><div className="panel" key={r.id}>
   <h3>{r.studentName} · {r.planName}</h3>
   <p>{r.reservationStatus!=='CONFIRMED'?'Reserva anulada':r.paymentStatus==='PAID'?'Pago confirmado':'Pago pendiente'} · {clp(r.amountClp)}</p>
   <ul>{[...new Map(r.seats.map(s=>[s.classId,s.class])).values()].map(c=><li key={c.id}>{c.day} {c.startTime} · {c.title}<br/>{r.seats.filter(s=>s.classId===c.id).map(s=>dateLabel(toIso(s.date))).join(', ')}</li>)}</ul>
   <a className="text-link" href={`/pago?codigo=${r.id}`}>Ver detalle y pago</a>
   <CalendarButton reservation={r}/>
  </div>):<p className="admin-note">Todavía no tienes reservas. <a className="text-link" href="/#horarios">Ver horarios</a></p>}
  {rows.length>0&&<p className="admin-note">Para cambiar o cancelar una reserva, escríbenos.</p>}

  <h2 className="admin-heading">Mis datos</h2>
  <div className="panel"><AccountForm user={{firstName:u.firstName,lastName:u.lastName,email:u.email,phone:u.phone}}/></div>
 </main>;
}
