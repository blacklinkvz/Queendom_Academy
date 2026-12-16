'use server';
import {revalidatePath} from 'next/cache';
import {prisma} from '@/lib/prisma';
import {requireAdmin} from '@/lib/admin-auth';
import {ManageError,Result,attempt} from '@/lib/manage';
import {newToken,tokenHash} from '@/lib/user-auth';
import {currentTerms} from '@/lib/terms';

// Publica una versión nueva. Las anteriores se conservan como respaldo de lo que aceptó cada reserva.
export async function saveTerms(form:FormData):Promise<Result>{
 await requireAdmin();
 const content=String(form.get('content')??'').replace(/\r\n?/g,'\n').trim();
 if(!content||content.length>50000)return {error:'Escribe los términos y condiciones (hasta 50.000 caracteres).'};
 const done=await attempt(async()=>{
  if((await currentTerms())?.content===content)throw new ManageError('No hay cambios que publicar.');
  await prisma.terms.create({data:{content}});
 });
 if('error' in done)return done;
 revalidatePath('/admin','layout');
 return {ok:'Términos publicados. Desde ahora son los que se aceptan al reservar.'};
}

const RESET_MS=24*60*60*1000;
// Crea un enlace de un solo uso, válido por 24 horas. Reemplaza al anterior.
export async function createResetLink(userId:string):Promise<{error:string}|{path:string}>{
 await requireAdmin();
 const token=newToken();
 const done=await attempt(async()=>{
  const r=await prisma.user.updateMany({where:{id:String(userId)},data:{resetHash:tokenHash(token),resetExpiresAt:new Date(Date.now()+RESET_MS)}});
  if(!r.count)throw new ManageError('El usuario ya no existe.');
 });
 return 'error' in done?done:{path:`/recuperar?token=${token}`};
}
