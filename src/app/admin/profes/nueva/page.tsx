import {requireAdmin} from '@/lib/admin-auth';
import {TeacherForm} from '../../forms';

export const dynamic='force-dynamic';
export const metadata={title:'Agregar profe | Queendom Academy',robots:{index:false,follow:false}};

export default async function NewTeacher(){
 await requireAdmin();
 return <main className="wrap simple-page">
  <a href="/admin" className="text-link">Volver a la gestión</a>
  <h1>AGREGAR PROFE</h1>
  <div className="panel"><TeacherForm teacher={null}/></div>
 </main>;
}
