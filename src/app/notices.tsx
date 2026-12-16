'use client';
import {useEffect,useState} from 'react';
import {NoticeView,isExternal} from '@/lib/content';
import Modal from './modal';
import RichText from './rich-text';

export function NoticeModal({notice:n,onClose}:{notice:NoticeView;onClose:()=>void}){
 return <Modal title={n.title} onClose={onClose}>
  {n.imageId&&<img className="notice-image" src={`/api/media/${n.imageId}`} alt={n.imageAlt}/>}
  {n.body&&<RichText text={n.body}/>}
  {n.buttonText&&<a className="button notice-button" href={n.buttonUrl} onClick={onClose} {...(isExternal(n.buttonUrl)?{target:'_blank',rel:'noopener noreferrer'}:{})}>{n.buttonText}</a>}
 </Modal>;
}

// Recuerda en el navegador qué avisos ya se cerraron. La versión cambia al editar el aviso.
const key=(n:NoticeView)=>`aviso:${n.id}:${n.version}`;
const today=()=>new Date().toDateString();
function seen(n:NoticeView){
 try{
  if(n.frequency==='session')return sessionStorage.getItem(key(n))!==null;
  const v=localStorage.getItem(key(n));
  return n.frequency==='daily'?v===today():v!==null;
 }catch{return false;} // almacenamiento bloqueado: se muestra igual
}
function remember(n:NoticeView){
 try{(n.frequency==='session'?sessionStorage:localStorage).setItem(key(n),today());}catch{}
}

// Muestra los avisos pendientes de a uno.
export default function Notices({notices}:{notices:NoticeView[]}){
 const [queue,setQueue]=useState<NoticeView[]>([]);
 useEffect(()=>{
  const t=setTimeout(()=>{
   // No interrumpe a quien ya abrió otra ventana, como la de reserva.
   if(!document.querySelector('dialog[open]'))setQueue(notices.filter(n=>!seen(n)));
  },700);
  return ()=>clearTimeout(t);
  // Solo al cargar la página.
  // eslint-disable-next-line react-hooks/exhaustive-deps
 },[]);
 const current=queue[0];
 return current?<NoticeModal key={current.id} notice={current} onClose={()=>{remember(current);setQueue(q=>q.filter(n=>n.id!==current.id));}}/>:null;
}
