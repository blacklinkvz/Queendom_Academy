// Reglas de los datos de la cuenta, sin dependencias del servidor.
export const MIN_USER_PASSWORD=8;
export const MAX_USER_PASSWORD=128;

// Acepta el RUT con o sin puntos y guion. Devuelve "12345678-5", o null si el dígito verificador no calza.
export function parseRut(input:string){
 const v=input.replace(/[.\s-]/g,'').toUpperCase();
 if(!/^\d{7,8}[\dK]$/.test(v))return null;
 const body=String(Number(v.slice(0,-1)));
 if(body.length<7)return null;
 let sum=0;
 [...body].reverse().forEach((d,i)=>{sum+=Number(d)*(2+i%6);});
 const rest=11-sum%11;
 const digit=rest===11?'0':rest===10?'K':String(rest);
 return digit===v.slice(-1)?`${body}-${digit}`:null;
}
export const formatRut=(rut:string)=>{const [body,digit]=rut.split('-');return `${body.replace(/\B(?=(\d{3})+$)/g,'.')}-${digit}`;};

export const isEmail=(v:string)=>v.length<=160&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const isPhone=(v:string)=>v.length<=22&&/^\+?[\d\s()-]+$/.test(v)&&/^\d{8,15}$/.test(v.replace(/\D/g,''));
export const cleanName=(v:string)=>v.trim().replace(/\s+/g,' ');

// Solo rutas de este sitio, para que el enlace de ingreso no pueda enviar a otra web.
export const safeNext=(v:unknown)=>typeof v==='string'&&v.length<=300&&/^\/(?![/\\])[^\s\\]*$/.test(v)?v:'/cuenta';

export const ROLES={STUDENT:'Alumno/a',GUARDIAN:'Apoderado/a'} as const;
