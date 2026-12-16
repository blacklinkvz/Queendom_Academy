import {prisma} from '@/lib/prisma';
import {Taken,santiagoNow} from '@/lib/academy';

export const toDate=(iso:string)=>new Date(`${iso}T00:00:00Z`);
export const toIso=(d:Date)=>d.toISOString().slice(0,10);

// Cupos ocupados desde hoy. Las reservas canceladas no cuentan.
export async function loadTaken():Promise<Taken>{
 const rows=await prisma.seat.groupBy({by:['classId','date'],where:{date:{gte:toDate(santiagoNow().date)},reservation:{reservationStatus:'CONFIRMED'}},_count:{_all:true}});
 return Object.fromEntries(rows.map(x=>[`${x.classId}|${toIso(x.date)}`,x._count._all]));
}
