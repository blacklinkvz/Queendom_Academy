import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import {cookies,headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {prisma} from '@/lib/prisma';

const COOKIE='queendom_admin';
const SESSION_MS=8*60*60*1000;
const MIN_PASSWORD=12;
const PLACEHOLDER='cambia-esta-clave';

// Devuelve null si la clave falta, es la de ejemplo o es demasiado corta: en ese caso nadie puede entrar.
function adminPassword(){
 const p=process.env.ADMIN_PASSWORD??'';
 return p.length<MIN_PASSWORD||p===PLACEHOLDER?null:p;
}
export const isAdminConfigured=()=>adminPassword()!==null;

const sha256=(v:string)=>createHash('sha256').update(v).digest();
export function checkPassword(input:string){
 const p=adminPassword();
 return p!==null&&timingSafeEqual(sha256(input),sha256(p));
}

// Al depender de la clave, cambiar ADMIN_PASSWORD invalida todas las sesiones abiertas.
const sessionId=(token:string,password:string)=>createHmac('sha256',password).update(token).digest('hex');

export async function createSession(){
 const p=adminPassword();
 if(!p)throw new Error('ADMIN_PASSWORD no está configurada.');
 const token=randomBytes(32).toString('base64url');
 const expiresAt=new Date(Date.now()+SESSION_MS);
 await prisma.adminSession.deleteMany({where:{expiresAt:{lt:new Date()}}});
 await prisma.adminSession.create({data:{id:sessionId(token,p),expiresAt}});
 const https=(await headers()).get('x-forwarded-proto')?.split(',')[0].trim()==='https';
 (await cookies()).set(COOKIE,token,{httpOnly:true,sameSite:'strict',secure:https,path:'/admin',expires:expiresAt});
}

export async function hasSession(){
 const p=adminPassword();
 const token=(await cookies()).get(COOKIE)?.value;
 if(!p||!token)return false;
 const s=await prisma.adminSession.findUnique({where:{id:sessionId(token,p)}});
 return s!==null&&s.expiresAt>new Date();
}

// Cada página y cada acción del panel debe llamarla: las acciones se pueden invocar sin pasar por la página.
export async function requireAdmin(){if(!await hasSession())redirect('/admin/login');}

export async function destroySession(){
 const p=adminPassword();
 const jar=await cookies();
 const token=jar.get(COOKIE)?.value;
 if(p&&token)await prisma.adminSession.deleteMany({where:{id:sessionId(token,p)}});
 jar.set(COOKIE,'',{httpOnly:true,sameSite:'strict',path:'/admin',maxAge:0});
}

// Límite global de intentos fallidos. No usa la IP porque la cabecera que la informa se puede falsificar.
const MAX_FAILURES=10;
const WINDOW_MS=60*1000;
const g=globalThis as unknown as {adminFailures?:{count:number;resetAt:number}};
function failures(){
 if(!g.adminFailures||g.adminFailures.resetAt<=Date.now())g.adminFailures={count:0,resetAt:Date.now()+WINDOW_MS};
 return g.adminFailures;
}
export const tooManyFailures=()=>failures().count>=MAX_FAILURES;
export const recordFailure=()=>{failures().count++;};
