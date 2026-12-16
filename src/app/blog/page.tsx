import {prisma} from '@/lib/prisma';
import {currentUser} from '@/lib/user-auth';
import SiteHeader from '../site-header';
import PostCard,{POST_CARD} from '../post-card';

export const dynamic='force-dynamic';
export const metadata={title:'Novedades | Queendom Academy',description:'Noticias, eventos y avisos de Queendom Academy.'};
const PER_PAGE=12;

export default async function Blog({searchParams}:{searchParams:Promise<{pagina?:string|string[]}>}){
 const {pagina}=await searchParams;
 const total=await prisma.post.count({where:{published:true}});
 const pages=Math.max(1,Math.ceil(total/PER_PAGE));
 const page=Math.min(pages,Math.max(1,Math.trunc(Number(pagina))||1));
 const posts=await prisma.post.findMany({where:{published:true},orderBy:{publishedAt:'desc'},skip:(page-1)*PER_PAGE,take:PER_PAGE,select:POST_CARD});
 return <>
  <SiteHeader home="/" news signedIn={await currentUser()!==null}/>
  <main className="wrap simple-page">
   <h1>NOVEDADES</h1>
   {posts.length?<div className="post-grid">{posts.map(p=><PostCard key={p.slug} post={p}/>)}</div>:<p className="admin-note">Todavía no hay publicaciones.</p>}
   {pages>1&&<nav className="pager" aria-label="Páginas">{page>1&&<a className="text-link" href={`/blog?pagina=${page-1}`}>Más recientes</a>}<span>Página {page} de {pages}</span>{page<pages&&<a className="text-link" href={`/blog?pagina=${page+1}`}>Anteriores</a>}</nav>}
  </main>
 </>;
}
