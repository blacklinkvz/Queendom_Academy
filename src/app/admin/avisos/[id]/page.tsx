import {notFound} from 'next/navigation';
import {prisma} from '@/lib/prisma';
import {requireAdmin} from '@/lib/admin-auth';
import {noticeStatus,noticeView} from '@/lib/notices';
import {toIso} from '@/lib/seats';
import {DeleteNotice,NoticeForm,NoticePreview} from '../../content-forms';

export const dynamic='force-dynamic';
export const metadata={title:'Aviso | Queendom Academy',robots:{index:false,follow:false}};

export default async function EditNotice({params}:{params:Promise<{id:string}>}){
 await requireAdmin();
 const {id}=await params;
 const n=await prisma.notice.findUnique({where:{id}});
 if(!n)notFound();
 const view=noticeView(n);
 return <main className="wrap simple-page">
  <a href="/admin#avisos" className="text-link">Volver a la gestión</a>
  <h1>EDITAR AVISO</h1>
  <p className="admin-note">Estado: {noticeStatus(n)}. La vista previa muestra lo último guardado.</p>
  <NoticePreview notice={view}/>
  <div className="panel"><NoticeForm notice={{...view,active:n.active,startsOn:n.startsOn?toIso(n.startsOn):'',endsOn:n.endsOn?toIso(n.endsOn):''}}/></div>
  <div className="panel"><DeleteNotice id={n.id}/></div>
 </main>;
}
