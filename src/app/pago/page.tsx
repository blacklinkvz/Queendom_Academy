import {redirect} from 'next/navigation';
import {prisma} from '@/lib/prisma';
import {requireUser} from '@/lib/user-auth';
import {clp,dateLabel} from '@/lib/academy';
import CalendarButton from '../calendar-button';

export const dynamic='force-dynamic';
export const metadata={title:'Mi reserva | Queendom Academy',robots:{index:false,follow:false}};

export default async function Payment({searchParams}:{searchParams:Promise<{codigo?:string|string[]}>}){
 const {codigo}=await searchParams;
 const code=typeof codigo==='string'?codigo.trim().toLowerCase().slice(0,36):'';
 if(!code)redirect('/cuenta');
 const found=await load(code);
 // Las reservas anteriores a las cuentas no tienen dueño: se siguen consultando solo con su código.
 const old=found!==null&&found.userId===null;
 const user=old?null:await requireUser(`/pago?codigo=${encodeURIComponent(code)}`);
 const r=old||found?.userId===user?.id?found:null; // cada persona ve solo sus reservas
 return <main className="wrap simple-page">
  <a href="/" className="text-link">Volver a Queendom Academy</a>
  <h1>MI RESERVA</h1>
  {r?<Details r={r}/>:<p className="error" role="alert">No encontramos esa reserva en tu cuenta.</p>}
  <a className="text-link" href="/cuenta">Ver todas mis reservas</a>
 </main>;
}

type Full=NonNullable<Awaited<ReturnType<typeof load>>>;
const load=(id:string)=>prisma.reservation.findUnique({where:{id},include:{seats:{include:{class:{include:{teacher:true}}},orderBy:{date:'asc'}}}});

function Details({r}:{r:Full}){
 const env=process.env;
 const paid=r.paymentStatus==='PAID';
 const active=r.reservationStatus==='CONFIRMED';
 const classes=[...new Map(r.seats.map(s=>[s.classId,s.class])).values()];
 const phone=env.WHATSAPP_NUMBER??'';
 const text=`Hola Queendom Academy. Envío el comprobante de mi reserva ${r.id}. Nombre: ${r.studentName}. Plan: ${r.planName}. Total: ${clp(r.amountClp)}.`;
 const bank=[env.TRANSFER_ACCOUNT_NAME,env.TRANSFER_TAX_ID&&`RUT: ${env.TRANSFER_TAX_ID}`,env.TRANSFER_BANK,env.TRANSFER_ACCOUNT_TYPE,env.TRANSFER_ACCOUNT_NUMBER&&`N.º de cuenta: ${env.TRANSFER_ACCOUNT_NUMBER}`,env.TRANSFER_EMAIL].filter(Boolean).join('\n');
 return <>
  <div className="panel active-booking">
   <h2>{!active?'Reserva anulada':paid?'Pago confirmado':'Cupo reservado · pago pendiente'}</h2>
   <p>{r.studentName} · {r.planName}{r.enrollment?' + matrícula':''}</p>
   <ul>{classes.map(c=><li key={c.id}><strong>{c.day} {c.startTime}</strong> · {c.title} · Profe {c.teacher.name}<br/>{r.seats.filter(s=>s.classId===c.id).map(s=>dateLabel(s.date.toISOString().slice(0,10))).join(', ')}</li>)}</ul>
   <p>Código de reserva</p>
   <pre>{r.id}</pre>
   <div className="total"><span>Total</span><strong>{clp(r.amountClp)}</strong></div>
   <CalendarButton reservation={r}/>
  </div>
  {active&&!paid&&<div className="panel bank-details">
   <h2>Datos de transferencia</h2>
   {env.TRANSFER_ACCOUNT_NUMBER?<pre>{bank}</pre>:<p>Solicita los datos de transferencia a la academia.</p>}
   <p>Transfiere el total y envía el comprobante por WhatsApp. La academia confirmará tu pago.</p>
   {/^\d{8,15}$/.test(phone)&&<div className="actions"><a className="button" href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer">Enviar comprobante por WhatsApp</a></div>}
  </div>}
 </>;
}
