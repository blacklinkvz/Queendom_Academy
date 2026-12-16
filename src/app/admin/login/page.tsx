import {redirect} from 'next/navigation';
import {hasSession,isAdminConfigured} from '@/lib/admin-auth';
import {login} from '../actions';

export const dynamic='force-dynamic';
export const metadata={title:'Gestión | Queendom Academy',robots:{index:false,follow:false}};

const ERRORS:Record<string,string>={invalid:'Clave incorrecta.',limit:'Demasiados intentos. Espera un minuto y vuelve a probar.'};

export default async function Login({searchParams}:{searchParams:Promise<{error?:string|string[]}>}){
 if(await hasSession())redirect('/admin');
 const {error}=await searchParams;
 const message=typeof error==='string'?ERRORS[error]:undefined;
 return <main className="wrap simple-page">
  <a href="/" className="text-link">Volver a Queendom Academy</a>
  <h1>GESTIÓN DE QUEENDOM</h1>
  <div className="panel">{isAdminConfigured()?<form action={login}>
   <label>Clave<input name="password" type="password" autoComplete="current-password" required autoFocus/></label>
   {message&&<p className="error" role="alert">{message}</p>}
   <button className="button">Iniciar sesión</button>
  </form>:<p>El acceso está desactivado. Define en ADMIN_PASSWORD una clave propia de al menos 12 caracteres.</p>}</div>
 </main>;
}
