'use server';
import {redirect} from 'next/navigation';
import {Prisma} from '@prisma/client';
import {prisma} from '@/lib/prisma';
import {ManageError,Result,attempt} from '@/lib/manage';
import {MAX_USER_PASSWORD,MIN_USER_PASSWORD,cleanName,isEmail,isPhone,parseRut,safeNext} from '@/lib/account';
import {clearAttempts,createUserSession,currentUser,destroyUserSession,hashPassword,takeAttempt,tokenHash,verifyPassword} from '@/lib/user-auth';

const LIMIT='Demasiados intentos. Espera cinco minutos y vuelve a probar.';
const text=(f:FormData,name:string)=>String(f.get(name)??'');
const passwordError=(p:string)=>p.length<MIN_USER_PASSWORD||p.length>MAX_USER_PASSWORD?`La clave debe tener entre ${MIN_USER_PASSWORD} y ${MAX_USER_PASSWORD} caracteres.`:null;

function profile(f:FormData):{error:string}|{data:{firstName:string;lastName:string;email:string;phone:string}}{
 const data={firstName:cleanName(text(f,'firstName')),lastName:cleanName(text(f,'lastName')),email:text(f,'email').trim().toLowerCase(),phone:text(f,'phone').trim()};
 if(!data.firstName||data.firstName.length>60)return {error:'Escribe tu nombre (hasta 60 caracteres).'};
 if(!data.lastName||data.lastName.length>60)return {error:'Escribe tu apellido (hasta 60 caracteres).'};
 if(!isEmail(data.email))return {error:'Ingresa un correo válido.'};
 if(!isPhone(data.phone))return {error:'Ingresa un teléfono válido.'};
 return {data};
}
// Correo y RUT son únicos en la base.
async function unique<T>(work:()=>Promise<T>){
 try{return await work();}catch(e){
  if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==='P2002')throw new ManageError('Ya existe una cuenta con ese correo o RUT.');
  throw e;
 }
}

export async function register(next:string,f:FormData):Promise<Result>{
 const p=profile(f);
 if('error' in p)return p;
 const rut=parseRut(text(f,'rut'));
 if(!rut)return {error:'El RUT no es válido. Revisa el número y el dígito verificador.'};
 const password=text(f,'password');
 const bad=passwordError(password);
 if(bad)return {error:bad};
 if(password!==text(f,'repeat'))return {error:'Las claves no coinciden.'};
 const done=await attempt(async()=>{
  const passwordHash=await hashPassword(password);
  const u=await unique(()=>prisma.user.create({data:{...p.data,rut,passwordHash}}));
  await createUserSession(u.id);
 });
 if('error' in done)return done;
 redirect(safeNext(next));
}

export async function signIn(next:string,f:FormData):Promise<Result>{
 const email=text(f,'email').trim().toLowerCase();
 const password=text(f,'password');
 const wrong={error:'Correo o clave incorrectos.'};
 if(!isEmail(email)||!password||password.length>MAX_USER_PASSWORD)return wrong;
 if(!takeAttempt(email))return {error:LIMIT};
 const done=await attempt(async()=>{
  const u=await prisma.user.findUnique({where:{email}});
  if(!await verifyPassword(password,u?.passwordHash)||!u)return false;
  clearAttempts(email);
  await createUserSession(u.id);
  return true;
 });
 if('error' in done)return done;
 if(!done.value)return wrong;
 redirect(safeNext(next));
}

export async function signOut(){
 await destroyUserSession();
 redirect('/');
}

// Guarda los datos y, si se escribió una, la clave nueva. Pide la clave actual para confirmar.
export async function saveAccount(f:FormData):Promise<Result>{
 const u=await currentUser();
 if(!u)redirect('/ingresar');
 const p=profile(f);
 if('error' in p)return p;
 const next=text(f,'newPassword');
 const bad=next?passwordError(next):null;
 if(bad)return {error:bad};
 if(!takeAttempt(u.email))return {error:LIMIT};
 const done=await attempt(async()=>{
  if(!await verifyPassword(text(f,'password').slice(0,MAX_USER_PASSWORD+1),u.passwordHash))throw new ManageError('La clave actual no es correcta.');
  clearAttempts(u.email);
  const passwordHash=next?await hashPassword(next):u.passwordHash;
  await unique(()=>prisma.user.update({where:{id:u.id},data:{...p.data,passwordHash}}));
  if(next){
   // Cierra las sesiones abiertas en otros equipos.
   await prisma.userSession.deleteMany({where:{userId:u.id}});
   await createUserSession(u.id);
  }
 });
 return 'error' in done?done:{ok:next?'Datos y clave actualizados.':'Datos actualizados.'};
}

// Usa el enlace de un solo uso que genera la academia desde el panel.
export async function resetPassword(token:string,f:FormData):Promise<Result>{
 const password=text(f,'password');
 const bad=passwordError(password);
 if(bad)return {error:bad};
 if(password!==text(f,'repeat'))return {error:'Las claves no coinciden.'};
 const resetHash=tokenHash(String(token));
 const done=await attempt(async()=>{
  const u=await prisma.user.findUnique({where:{resetHash}});
  const passwordHash=await hashPassword(password);
  const r=u&&await prisma.user.updateMany({where:{id:u.id,resetHash,resetExpiresAt:{gt:new Date()}},data:{passwordHash,resetHash:null,resetExpiresAt:null}});
  if(!u||!r?.count)throw new ManageError('El enlace ya se usó o venció. Pide uno nuevo a la academia.');
  clearAttempts(u.email);
  await prisma.userSession.deleteMany({where:{userId:u.id}});
  await createUserSession(u.id);
 });
 if('error' in done)return done;
 redirect('/cuenta');
}
