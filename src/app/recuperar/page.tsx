import {prisma} from '@/lib/prisma';
import {tokenHash} from '@/lib/user-auth';
import {ResetForm} from '../cuenta/forms';

export const dynamic='force-dynamic';
export const metadata={title:'Crear una clave nueva | Queendom Academy',robots:{index:false,follow:false},referrer:'no-referrer' as const};

export default async function Reset({searchParams}:{searchParams:Promise<{token?:string|string[]}>}){
 const {token}=await searchParams;
 const value=typeof token==='string'?token:'';
 const u=value?await prisma.user.findFirst({where:{resetHash:tokenHash(value),resetExpiresAt:{gt:new Date()}},select:{firstName:true}}):null;
 return <main className="wrap simple-page">
  <a href="/" className="text-link">Volver a Queendom Academy</a>
  <h1>CREAR UNA CLAVE NUEVA</h1>
  {u?<div className="panel"><p>Hola, {u.firstName}. Elige la clave nueva de tu cuenta.</p><ResetForm token={value}/></div>
   :<p className="error" role="alert">El enlace ya se usó o venció. Pide uno nuevo a la academia.</p>}
 </main>;
}
