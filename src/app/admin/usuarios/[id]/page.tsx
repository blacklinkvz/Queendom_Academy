import {notFound} from 'next/navigation';
import {prisma} from '@/lib/prisma';
import {requireAdmin} from '@/lib/admin-auth';
import {formatRut} from '@/lib/account';
import {longDate} from '@/lib/content';
import {ResetLink} from '../../account-forms';

export const dynamic='force-dynamic';
export const metadata={title:'Usuario | Queendom Academy',robots:{index:false,follow:false}};

export default async function UserPage({params}:{params:Promise<{id:string}>}){
 await requireAdmin();
 const {id}=await params;
 const u=await prisma.user.findUnique({where:{id},include:{reservations:{orderBy:{createdAt:'desc'}}}});
 if(!u)notFound();
 return <main className="wrap simple-page">
  <a href="/admin#usuarios" className="text-link">Volver a la gestión</a>
  <h1>USUARIO</h1>
  <div className="panel">
   <h2>{u.firstName} {u.lastName}</h2>
   <p>RUT {formatRut(u.rut)}</p>
   <p>{u.email} · {u.phone}</p>
   <p>Cuenta creada el {longDate(u.createdAt)}</p>
  </div>
  <h2 className="admin-heading">Reservas</h2>
  {u.reservations.length?<div className="panel"><ul>{u.reservations.map(r=><li key={r.id}><a className="text-link" href={`/admin/reservas/${r.id}`}>{r.studentName} · {r.planName}</a> · {longDate(r.createdAt)}{r.reservationStatus!=='CONFIRMED'?' · cancelada':''}</li>)}</ul></div>:<p className="admin-note">No tiene reservas.</p>}
  <h2 className="admin-heading">Olvidó su clave</h2>
  <div className="panel"><p>Antes de enviar el enlace, confirma que quien lo pide es esta persona, por ejemplo escribiendo al teléfono de su cuenta.</p><ResetLink userId={u.id}/></div>
 </main>;
}
