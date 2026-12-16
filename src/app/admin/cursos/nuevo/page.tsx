import {prisma} from '@/lib/prisma';
import {requireAdmin} from '@/lib/admin-auth';
import {santiagoNow} from '@/lib/academy';
import {CourseForm} from '../../forms';

export const dynamic='force-dynamic';
export const metadata={title:'Crear curso | Queendom Academy',robots:{index:false,follow:false}};

export default async function NewCourse(){
 await requireAdmin();
 const teachers=await prisma.teacher.findMany({select:{id:true,name:true},orderBy:{name:'asc'}});
 return <main className="wrap simple-page">
  <a href="/admin" className="text-link">Volver a la gestión</a>
  <h1>CREAR CURSO</h1>
  <div className="panel"><CourseForm course={null} teachers={teachers} today={santiagoNow().date}/></div>
 </main>;
}
