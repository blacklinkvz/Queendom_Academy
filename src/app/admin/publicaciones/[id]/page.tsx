import {notFound} from 'next/navigation';
import {prisma} from '@/lib/prisma';
import {requireAdmin} from '@/lib/admin-auth';
import RichText from '../../../rich-text';
import {DeletePost,PostForm} from '../../content-forms';

export const dynamic='force-dynamic';
export const metadata={title:'Publicación | Queendom Academy',robots:{index:false,follow:false}};

export default async function EditPost({params}:{params:Promise<{id:string}>}){
 await requireAdmin();
 const {id}=await params;
 const p=await prisma.post.findUnique({where:{id}});
 if(!p)notFound();
 return <main className="wrap simple-page">
  <a href="/admin#publicaciones" className="text-link">Volver a la gestión</a>
  <h1>EDITAR PUBLICACIÓN</h1>
  <p className="admin-note">{p.published?<>Publicada · <a className="text-link" href={`/blog/${p.slug}`} target="_blank">Ver en la web</a></>:'Borrador: solo se ve aquí.'}</p>
  <div className="panel"><PostForm post={{id:p.id,title:p.title,summary:p.summary,content:p.content,imageId:p.imageId,imageAlt:p.imageAlt,published:p.published}}/></div>
  <h2 className="admin-heading">Vista previa de lo guardado</h2>
  <div className="panel post-preview"><h3>{p.title}</h3>{p.imageId&&<img className="post-image" src={`/api/media/${p.imageId}`} alt={p.imageAlt}/>}<RichText text={p.content}/></div>
  <div className="panel"><DeletePost id={p.id}/></div>
 </main>;
}
