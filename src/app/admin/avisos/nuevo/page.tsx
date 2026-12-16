import {requireAdmin} from '@/lib/admin-auth';
import {NoticeForm} from '../../content-forms';

export const dynamic='force-dynamic';
export const metadata={title:'Crear aviso | Queendom Academy',robots:{index:false,follow:false}};

export default async function NewNotice(){
 await requireAdmin();
 return <main className="wrap simple-page">
  <a href="/admin#avisos" className="text-link">Volver a la gestión</a>
  <h1>CREAR AVISO</h1>
  <p className="admin-note">Aparece como ventana flotante en la página principal.</p>
  <div className="panel"><NoticeForm notice={null}/></div>
 </main>;
}
