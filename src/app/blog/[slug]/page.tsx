import {cache} from 'react';
import {notFound} from 'next/navigation';
import {prisma} from '@/lib/prisma';
import {currentUser} from '@/lib/user-auth';
import {longDate} from '@/lib/content';
import SiteHeader from '../../site-header';
import RichText from '../../rich-text';

export const dynamic='force-dynamic';
type Props={params:Promise<{slug:string}>};
const load=cache((slug:string)=>prisma.post.findFirst({where:{slug,published:true}}));

export async function generateMetadata({params}:Props){
 const p=await load((await params).slug);
 return p?{title:`${p.title} | Queendom Academy`,description:p.summary||undefined}:{title:'Publicación no encontrada | Queendom Academy'};
}

export default async function Post({params}:Props){
 const p=await load((await params).slug);
 if(!p)notFound();
 return <>
  <SiteHeader home="/" news signedIn={await currentUser()!==null}/>
  <main className="wrap simple-page"><article className="post">
   <a href="/blog" className="text-link">Todas las novedades</a>
   <h1>{p.title}</h1>
   {p.publishedAt&&<p className="admin-note">{longDate(p.publishedAt)}</p>}
   {p.imageId&&<img className="post-image" src={`/api/media/${p.imageId}`} alt={p.imageAlt}/>}
   <RichText text={p.content}/>
  </article></main>
 </>;
}
