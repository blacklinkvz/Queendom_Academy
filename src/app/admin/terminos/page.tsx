import {prisma} from '@/lib/prisma';
import {requireAdmin} from '@/lib/admin-auth';
import RichText from '../../rich-text';
import {TermsForm} from '../account-forms';

export const dynamic='force-dynamic';
export const metadata={title:'Términos y condiciones | Queendom Academy',robots:{index:false,follow:false}};
const when=(d:Date)=>new Intl.DateTimeFormat('es-CL',{timeZone:'America/Santiago',dateStyle:'long',timeStyle:'short'}).format(d);

export default async function Terms({searchParams}:{searchParams:Promise<{version?:string|string[]}>}){
 await requireAdmin();
 const {version}=await searchParams;
 const versions=await prisma.terms.findMany({orderBy:{createdAt:'desc'},include:{_count:{select:{reservations:true}}}});
 const current=versions[0];
 return <main className="wrap simple-page">
  <a href="/admin#terminos" className="text-link">Volver a la gestión</a>
  <h1>TÉRMINOS Y CONDICIONES</h1>
  <p className="admin-note">{current?<>Vigentes desde el {when(current.createdAt)} · <a className="text-link" href="/terminos" target="_blank">Ver en la web</a></>:'Aún no hay términos publicados. Las reservas ya piden aceptarlos, así que publica el texto cuanto antes.'}</p>
  <div className="panel"><TermsForm content={current?.content??''}/></div>
  {versions.length>0&&<><h2 className="admin-heading">Versiones publicadas</h2>
   {versions.map(v=><details key={v.id} open={v.id===version}><summary>{when(v.createdAt)}{v===current?' · vigente':''} · {v._count.reservations} {v._count.reservations===1?'reserva la aceptó':'reservas la aceptaron'}</summary><div className="panel post-preview"><RichText text={v.content}/></div></details>)}</>}
 </main>;
}
