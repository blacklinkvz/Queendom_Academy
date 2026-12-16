import {redirect} from 'next/navigation';
import {currentUser} from '@/lib/user-auth';
import {safeNext} from '@/lib/account';
import {EMAIL} from '@/lib/academy';
import {SignInForm} from '../cuenta/forms';

export const dynamic='force-dynamic';
export const metadata={title:'Ingresar | Queendom Academy',robots:{index:false,follow:false}};

export default async function SignIn({searchParams}:{searchParams:Promise<{volver?:string|string[]}>}){
 const next=safeNext((await searchParams).volver);
 if(await currentUser())redirect(next);
 const phone=process.env.WHATSAPP_NUMBER??'';
 const help=/^\d{8,15}$/.test(phone)?`https://wa.me/${phone}?text=${encodeURIComponent('Hola Queendom Academy. Olvidé la clave de mi cuenta.')}`:`mailto:${EMAIL}`;
 return <main className="wrap simple-page">
  <a href="/" className="text-link">Volver a Queendom Academy</a>
  <h1>INGRESAR</h1>
  <div className="panel"><SignInForm next={next}/></div>
  <p className="admin-note">¿No tienes cuenta? <a className="text-link" href={`/registro?volver=${encodeURIComponent(next)}`}>Crear cuenta</a></p>
  <p className="admin-note">¿Olvidaste tu clave? <a className="text-link" href={help} target="_blank" rel="noreferrer">Escríbenos</a> y te enviaremos un enlace para crear otra.</p>
 </main>;
}
