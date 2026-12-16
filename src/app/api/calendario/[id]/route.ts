import {prisma} from '@/lib/prisma';
import {currentUser} from '@/lib/user-auth';
import {calendarFile} from '@/lib/calendar';

export async function GET(_req:Request,{params}:{params:Promise<{id:string}>}){
 const {id}=await params;
 const r=await prisma.reservation.findUnique({where:{id},include:{seats:{include:{class:{include:{teacher:true}}}}}});
 // Igual que en /pago: cada persona ve solo lo suyo; las reservas sin cuenta se abren con su código.
 if(!r||(r.userId!==null&&r.userId!==(await currentUser())?.id))return new Response('No encontramos esa reserva.',{status:404,headers:{'Content-Type':'text/plain; charset=utf-8'}});
 return new Response(calendarFile(r),{headers:{
  'Content-Type':'text/calendar; charset=utf-8',
  'Content-Disposition':'attachment; filename="clases-queendom.ics"',
  'Cache-Control':'private, no-store',
 }});
}
