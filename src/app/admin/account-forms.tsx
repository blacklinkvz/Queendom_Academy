'use client';
import {useState} from 'react';
import {Message,useAction} from '../action-form';
import {createResetLink,saveTerms} from './account-actions';

export function TermsForm({content}:{content:string}){
 const {pending,result,run}=useAction();
 return <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(()=>saveTerms(f));}}>
  <label>Texto<textarea className="tall" name="content" required maxLength={50000} defaultValue={content}/><small>Deja una línea en blanco entre párrafos. Usa ## para un subtítulo, - para una lista, **negrita** y [texto](https://enlace).</small></label>
  <Message result={result}/>
  <button className="button" disabled={pending}>{pending?'Publicando…':'Publicar'}</button>
 </form>;
}

export function ResetLink({userId}:{userId:string}){
 const {pending,result,run}=useAction();
 const [url,setUrl]=useState('');
 return <>
  <button type="button" className="button outline" disabled={pending} onClick={()=>run(async()=>{
   const r=await createResetLink(userId);
   if('error' in r){setUrl('');return r;}
   setUrl(location.origin+r.path);
   return {ok:'Enlace creado. Envíaselo solo a esta persona: sirve una vez y vence en 24 horas.'};
  })}>{pending?'Creando…':'Crear enlace para cambiar la clave'}</button>
  <Message result={result}/>
  {url&&<pre>{url}</pre>}
 </>;
}
