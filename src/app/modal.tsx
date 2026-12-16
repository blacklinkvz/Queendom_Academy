'use client';
import {useEffect,useRef} from 'react';
import Icon from './icon-set';

export default function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:React.ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const d=ref.current;if(d&&!d.open)d.showModal();},[]);
 // Avisa de inmediato: el evento close del navegador puede llegar tarde si se cambia de página.
 const close=()=>{ref.current?.close();onClose();};
 return <dialog ref={ref} className="modal" aria-labelledby="dialog-title" onClose={onClose}>
  <div className="modal-head"><h2 id="dialog-title">{title}</h2><button type="button" className="icon-button" aria-label="Cerrar" onClick={close}><Icon name="close"/></button></div>
  {children}
 </dialog>;
}
