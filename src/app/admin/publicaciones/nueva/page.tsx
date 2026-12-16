import {requireAdmin} from '@/lib/admin-auth';
import {PostForm} from '../../content-forms';

export const dynamic='force-dynamic';
export const metadata={title:'Nueva publicación | Queendom Academy',robots:{index:false,follow:false}};

export default async function NewPost(){
 await requireAdmin();
 return <main className="wrap simple-page">
  <a href="/admin#publicaciones" className="text-link">Volver a la gestión</a>
  <h1>NUEVA PUBLICACIÓN</h1>
  <div className="panel"><PostForm post={null}/></div>
 </main>;
}
