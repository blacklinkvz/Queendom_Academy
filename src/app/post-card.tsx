import {longDate} from '@/lib/content';

export type PostCardData={slug:string;title:string;summary:string;imageId:string|null;publishedAt:Date|null};
export const POST_CARD={slug:true,title:true,summary:true,imageId:true,publishedAt:true} as const;

export default function PostCard({post:p}:{post:PostCardData}){
 return <a className="post-card" href={`/blog/${p.slug}`}>
  {p.imageId?<img src={`/api/media/${p.imageId}`} alt="" loading="lazy"/>:<div className="post-blank" aria-hidden="true">Q</div>}
  <div>{p.publishedAt&&<small>{longDate(p.publishedAt)}</small>}<h3>{p.title}</h3>{p.summary&&<p>{p.summary}</p>}</div>
 </a>;
}
