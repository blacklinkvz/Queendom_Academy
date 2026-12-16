import {notFound} from 'next/navigation';
import {prisma} from '@/lib/prisma';
import {requireAdmin} from '@/lib/admin-auth';
import {DAYS,dateLabel} from '@/lib/academy';
import {toIso} from '@/lib/seats';
import {DeleteTeacher,TeacherForm} from '../../forms';

export const dynamic='force-dynamic';
export const metadata={title:'Profe | Queendom Academy',robots:{index:false,follow:false}};

export default async function Teacher({params}:{params:Promise<{id:string}>}){
 await requireAdmin();
 const {id}=await params;
 const t=await prisma.teacher.findUnique({where:{id},include:{classes:{orderBy:{startTime:'asc'}}}});
 if(!t)notFound();
 const classes=t.classes.sort((a,b)=>DAYS.indexOf(a.day)-DAYS.indexOf(b.day));
 return <main className="wrap simple-page">
  <a href="/admin" className="text-link">Volver a la gestión</a>
  <h1>PROFE {t.name.toUpperCase()}</h1>
  <div className="panel"><TeacherForm teacher={{id:t.id,name:t.name,bio:t.bio,color:t.color}}/></div>

  <h2 className="admin-heading">Cursos asignados</h2>
  {classes.length?<div className="panel"><ul>{classes.map(c=><li key={c.id}><a className="text-link" href={`/admin/cursos/${c.id}`}>{c.day} {c.startTime} · {c.title}</a>{c.date?` · solo el ${dateLabel(toIso(c.date))}`:''}{c.isClosed?' · cerrado':''}</li>)}</ul><p>Para eliminar a esta profe, primero asigna sus cursos a otra persona.</p></div>
   :<><p className="admin-note">No tiene cursos asignados.</p><div className="panel"><DeleteTeacher id={t.id}/></div></>}
 </main>;
}
