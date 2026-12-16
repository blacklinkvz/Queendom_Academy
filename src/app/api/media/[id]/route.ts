import {prisma} from '@/lib/prisma';

export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const img=await prisma.image.findUnique({where:{id}});
 if(!img)return new Response('No encontrada',{status:404});
 // Una imagen nunca cambia: al reemplazarla se crea otra con un id nuevo.
 return new Response(new Uint8Array(img.data),{headers:{
  'Content-Type':img.mime,
  'Cache-Control':'public, max-age=31536000, immutable',
  'X-Content-Type-Options':'nosniff',
  'Content-Security-Policy':"default-src 'none'",
 }});
}
