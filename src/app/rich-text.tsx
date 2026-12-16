import {isExternal,isSafeUrl} from '@/lib/content';

// Formato simple y seguro: nunca interpreta HTML.
// "## Subtítulo", "- lista", **negrita**, [texto](enlace) y direcciones https:// sueltas.
const TOKEN=/\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|(https?:\/\/[^\s]+)/g;

const link=(url:string,text:string,key:number)=><a key={key} className="text-link" href={url} {...(isExternal(url)?{target:'_blank',rel:'noopener noreferrer'}:{})}>{text}</a>;
function inline(text:string){
 const out:React.ReactNode[]=[];
 let last=0;
 for(const m of text.matchAll(TOKEN)){
  let length=m[0].length;
  let node:React.ReactNode;
  if(m[1])node=<strong key={m.index}>{m[1]}</strong>;
  else if(m[2])node=isSafeUrl(m[3])?link(m[3],m[2],m.index):m[2];
  else{const url=m[4].replace(/[.,;:!?)]+$/,'');length=url.length;node=link(url,url,m.index);}
  out.push(text.slice(last,m.index),node);
  last=m.index+length;
 }
 out.push(text.slice(last));
 return out;
}

export default function RichText({text}:{text:string}){
 const blocks:{kind:'h'|'ul'|'p';lines:string[]}[]=[];
 let open=false;
 for(const raw of text.replace(/\r\n?/g,'\n').split('\n')){
  const line=raw.trim();
  if(!line){open=false;continue;}
  const kind=line.startsWith('## ')?'h':line.startsWith('- ')?'ul':'p';
  const value=kind==='h'?line.slice(3):kind==='ul'?line.slice(2):line;
  const last=blocks[blocks.length-1];
  if(open&&last.kind===kind&&kind!=='h')last.lines.push(value);
  else blocks.push({kind,lines:[value]});
  open=true;
 }
 return <div className="rich-text">{blocks.map((b,i)=>
  b.kind==='h'?<h2 key={i}>{inline(b.lines[0])}</h2>
  :b.kind==='ul'?<ul key={i}>{b.lines.map((l,j)=><li key={j}>{inline(l)}</li>)}</ul>
  :<p key={i}>{b.lines.map((l,j)=><span key={j}>{j>0&&<br/>}{inline(l)}</span>)}</p>)}</div>;
}
