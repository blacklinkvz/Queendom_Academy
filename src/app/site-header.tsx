'use client';
import {useState} from 'react';
import Icon from './icon-set';

// `home` es "" en la página principal y "/" en las demás, para que los enlaces a secciones funcionen en todas.
export function Wordmark({home=''}:{home?:string}){
 return <a className="wordmark" href={home||'#'} aria-label="Inicio de Queendom Academy"><Icon name="sparkles" size={23}/><span>QUEENDOM<small>ACADEMY</small></span></a>;
}

const LINKS=[['#horarios','Horarios'],['#planes','Planes'],['#profes','Profes'],['#contacto','Contacto']];
export default function SiteHeader({home='',news,signedIn}:{home?:string;news:boolean;signedIn:boolean}){
 const [open,setOpen]=useState(false);
 const links=LINKS.map(([href,label])=>[home+href,label]);
 if(news)links.splice(3,0,['/blog','Novedades']);
 links.push(signedIn?['/cuenta','Mi cuenta']:['/ingresar','Ingresar']);
 return <header className="site-header"><div className="wrap header-inner">
  <Wordmark home={home}/>
  <button className="menu-toggle" aria-label="Menú" aria-expanded={open} aria-controls="menu" onClick={()=>setOpen(!open)}><Icon name={open?'close':'menu'}/></button>
  <nav id="menu" className={open?'nav open':'nav'} aria-label="Navegación principal">{links.map(([href,label])=><a key={href} href={href} onClick={()=>setOpen(false)}>{label}</a>)}</nav>
  <a className="button header-cta" href={`${home}#horarios`}>Reserva tu clase</a>
 </div></header>;
}
