import {createHash,randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {cache} from 'react';
import {cookies,headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {prisma} from '@/lib/prisma';

const COOKIE='queendom_user';
const SESSION_MS=30*24*60*60*1000;
const derive=promisify(scrypt) as (password:string,salt:Buffer,length:number)=>Promise<Buffer>;

export const newToken=()=>randomBytes(32).toString('base64url');
// En la base solo se guarda el hash de los tokens.
export const tokenHash=(token:string)=>createHash('sha256').update(token).digest('hex');

export async function hashPassword(password:string){
 const salt=randomBytes(16);
 return `${salt.toString('hex')}:${(await derive(password,salt,64)).toString('hex')}`;
}
// Sin cuenta también calcula un hash, para que la demora no revele si el correo existe.
export async function verifyPassword(password:string,stored:string|undefined){
 const [salt,hash]=(stored??`${'0'.repeat(32)}:${'0'.repeat(128)}`).split(':');
 const ok=timingSafeEqual(await derive(password,Buffer.from(salt,'hex'),64),Buffer.from(hash,'hex'));
 return ok&&stored!==undefined;
}

const cookieOptions=async()=>({httpOnly:true,sameSite:'lax' as const,path:'/',secure:(await headers()).get('x-forwarded-proto')?.split(',')[0].trim()==='https'});
export async function createUserSession(userId:string){
 const token=newToken();
 const expiresAt=new Date(Date.now()+SESSION_MS);
 await prisma.userSession.deleteMany({where:{expiresAt:{lt:new Date()}}});
 await prisma.userSession.create({data:{id:tokenHash(token),userId,expiresAt}});
 (await cookies()).set(COOKIE,token,{...await cookieOptions(),expires:expiresAt});
}
export async function destroyUserSession(){
 const jar=await cookies();
 const token=jar.get(COOKIE)?.value;
 if(token)await prisma.userSession.deleteMany({where:{id:tokenHash(token)}});
 jar.set(COOKIE,'',{...await cookieOptions(),maxAge:0});
}

export const currentUser=cache(async()=>{
 const token=(await cookies()).get(COOKIE)?.value;
 if(!token)return null;
 const s=await prisma.userSession.findUnique({where:{id:tokenHash(token)},include:{user:true}});
 return s&&s.expiresAt>new Date()?s.user:null;
});
export async function requireUser(next:string){
 return await currentUser()??redirect(`/ingresar?volver=${encodeURIComponent(next)}`);
}

// Límite de intentos por cuenta. Se cuenta antes de verificar, para que los intentos simultáneos no lo salten.
const MAX_ATTEMPTS=10;
const WINDOW_MS=5*60*1000;
const g=globalThis as unknown as {userAttempts?:Map<string,{count:number;resetAt:number}>};
const attempts=g.userAttempts??=new Map();
export function takeAttempt(email:string){
 const now=Date.now();
 if(attempts.size>5000)for(const [k,v] of attempts)if(v.resetAt<=now)attempts.delete(k);
 const a=attempts.get(email);
 if(!a||a.resetAt<=now){attempts.set(email,{count:1,resetAt:now+WINDOW_MS});return true;}
 a.count++;
 return a.count<=MAX_ATTEMPTS;
}
export const clearAttempts=(email:string)=>{attempts.delete(email);};
