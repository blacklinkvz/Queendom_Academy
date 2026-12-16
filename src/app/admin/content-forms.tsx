'use client';
import {useState} from 'react';
import {FREQUENCIES,IMAGE_TYPES,MAX_IMAGE_BYTES,NoticeView} from '@/lib/content';
import {Result} from '@/lib/manage';
import {NoticeModal} from '../notices';
import {Message,useAction} from '../action-form';
import {Confirm} from './forms';
import {deleteNotice,deletePost,saveNotice,savePost} from './content-actions';

// Evita subir un archivo que el servidor va a rechazar por tamaño.
const tooBig=(f:FormData)=>{const x=f.get('image');return x instanceof File&&x.size>MAX_IMAGE_BYTES;};
const send=(f:FormData,save:()=>Promise<Result>)=>tooBig(f)?Promise.resolve({error:'La imagen puede pesar hasta 4 MB.'}):save();

function ImageFields({imageId,imageAlt}:{imageId:string|null;imageAlt:string}){
 return <>
  {imageId&&<><img className="admin-thumb" src={`/api/media/${imageId}`} alt={imageAlt||'Imagen actual'}/><label className="check-label"><input type="checkbox" name="removeImage"/> Quitar la imagen</label></>}
  <label>{imageId?'Reemplazar imagen':'Imagen (opcional)'}<input name="image" type="file" accept={IMAGE_TYPES}/><small>JPG, PNG, WebP o GIF, hasta 4 MB.</small></label>
  <label>Descripción de la imagen<input name="imageAlt" maxLength={200} defaultValue={imageAlt}/><small>La leen las personas que no pueden ver la imagen. Si la imagen trae texto, escríbelo aquí.</small></label>
 </>;
}
const FORMAT='Deja una línea en blanco entre párrafos. Usa ## para un subtítulo, - para una lista, **negrita** y [texto](https://enlace).';

type PostData={id:string;title:string;summary:string;content:string;imageId:string|null;imageAlt:string;published:boolean};
export function PostForm({post}:{post:PostData|null}){
 const {pending,result,run}=useAction();
 return <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(()=>send(f,()=>savePost(post?.id??null,f)));}}>
  <label>Título<input name="title" required maxLength={120} defaultValue={post?.title}/></label>
  <label>Resumen (opcional)<input name="summary" maxLength={240} defaultValue={post?.summary}/><small>Aparece en la lista de novedades.</small></label>
  <label>Contenido<textarea className="tall" name="content" required maxLength={20000} defaultValue={post?.content}/><small>{FORMAT}</small></label>
  <ImageFields key={post?.imageId??'none'} imageId={post?.imageId??null} imageAlt={post?.imageAlt??''}/>
  <label className="check-label"><input type="checkbox" name="published" defaultChecked={post?.published??false}/> Publicada en la web</label>
  <Message result={result}/>
  <button className="button" disabled={pending}>{pending?'Guardando…':post?'Guardar cambios':'Crear publicación'}</button>
 </form>;
}
export const DeletePost=({id}:{id:string})=><Confirm label="Eliminar publicación" question="¿Eliminar esta publicación y su imagen? No se puede deshacer." yes="Sí, eliminar" action={()=>deletePost(id)}/>;

type NoticeData=NoticeView&{active:boolean;startsOn:string;endsOn:string};
export function NoticeForm({notice}:{notice:NoticeData|null}){
 const {pending,result,run}=useAction();
 return <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(()=>send(f,()=>saveNotice(notice?.id??null,f)));}}>
  <label>Título<input name="title" required maxLength={80} defaultValue={notice?.title}/></label>
  <label>Mensaje<textarea name="body" maxLength={1500} defaultValue={notice?.body}/><small>{FORMAT}</small></label>
  <ImageFields key={notice?.imageId??'none'} imageId={notice?.imageId??null} imageAlt={notice?.imageAlt??''}/>
  <div className="form-pair">
   <label>Texto del botón (opcional)<input name="buttonText" maxLength={40} placeholder="Ver planes" defaultValue={notice?.buttonText}/></label>
   <label>Enlace del botón<input name="buttonUrl" maxLength={500} placeholder="#planes" defaultValue={notice?.buttonUrl}/></label>
  </div>
  <div className="form-trio">
   <label>Mostrar desde<input name="startsOn" type="date" defaultValue={notice?.startsOn}/></label>
   <label>Mostrar hasta<input name="endsOn" type="date" defaultValue={notice?.endsOn}/></label>
   <label>Frecuencia<select name="frequency" key={notice?.frequency} defaultValue={notice?.frequency??'session'}>{Object.entries(FREQUENCIES).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
  </div>
  <small>Sin fechas, se muestra mientras esté activo. La frecuencia es por persona y navegador; al guardar cambios, quienes ya lo cerraron lo verán otra vez.</small>
  <label className="check-label"><input type="checkbox" name="active" key={String(notice?.active)} defaultChecked={notice?.active??false}/> Aviso activo</label>
  <Message result={result}/>
  <button className="button" disabled={pending}>{pending?'Guardando…':notice?'Guardar cambios':'Crear aviso'}</button>
 </form>;
}
export const DeleteNotice=({id}:{id:string})=><Confirm label="Eliminar aviso" question="¿Eliminar este aviso y su imagen? No se puede deshacer." yes="Sí, eliminar" action={()=>deleteNotice(id)}/>;

export function NoticePreview({notice}:{notice:NoticeView}){
 const [open,setOpen]=useState(false);
 return <>
  <button type="button" className="button outline" onClick={()=>setOpen(true)}>Ver vista previa</button>
  {open&&<NoticeModal notice={notice} onClose={()=>setOpen(false)}/>}
 </>;
}
