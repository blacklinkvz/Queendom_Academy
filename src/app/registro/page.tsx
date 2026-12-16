import {redirect} from 'next/navigation';
import {currentUser} from '@/lib/user-auth';
import {safeNext} from '@/lib/account';
import {RegisterForm} from '../cuenta/forms';

export const dynamic='force-dynamic';
export const metadata={title:'Crear cuenta | Queendom Academy',robots:{index:false,follow:false}};

export default async function Register({searchParams}:{searchParams:Promise<{volver?:string|string[]}>}){
 const next=safeNext((await searchParams).volver);
 if(await currentUser())redirect(next);
 return <main className="wrap simple-page">
  <a href="/" className="text-link">Volver a Queendom Academy</a>
  <h1>CREAR CUENTA</h1>
  <p className="admin-note">Si reservas para un menor de edad, la cuenta va con los datos de su apoderado.</p>
  <div className="panel"><RegisterForm next={next}/></div>
  <p className="admin-note">¿Ya tienes cuenta? <a className="text-link" href={`/ingresar?volver=${encodeURIComponent(next)}`}>Ingresar</a></p>
 </main>;
}
