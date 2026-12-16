import {NextRequest,NextResponse} from 'next/server';
import {Prisma} from '@prisma/client';
import {prisma} from '@/lib/prisma';
import {ENROLLMENT_CLP,upcomingDates,weeklyDates,weeksOf} from '@/lib/academy';
import {toDate} from '@/lib/seats';
import {cleanName} from '@/lib/account';
import {currentUser} from '@/lib/user-auth';
import {currentTerms} from '@/lib/terms';

// Errores cuyo mensaje se puede mostrar a la alumna.
class ReservationError extends Error{}

const fail=(error:string,status:number)=>NextResponse.json({error},{status});

export async function POST(req:NextRequest){
 const user=await currentUser();
 if(!user)return fail('Ingresa a tu cuenta para reservar.',401);
 let f:FormData;
 try{f=await req.formData();}catch{return fail('Solicitud inválida.',400);}
 const field=(name:string)=>String(f.get(name)??'').trim();
 const planId=field('planId');
 const classIds=f.getAll('classId').map(String);
 const starts=f.getAll('date').map(String);
 const bookedAs=field('bookedAs');
 const studentName=bookedAs==='GUARDIAN'?cleanName(field('studentName')):`${user.firstName} ${user.lastName}`;
 const paymentMethod=field('method')||'transfer';

 if(bookedAs!=='STUDENT'&&bookedAs!=='GUARDIAN')return fail('Indica si eres alumno o apoderado.',400);
 if(!studentName)return fail('Escribe el nombre y apellido del alumno.',400);
 if(!planId||!classIds.length||classIds.some(v=>!v)||starts.some(v=>!v))return fail('Completa todos los campos.',400);
 if(studentName.length>121)return fail('El nombre es demasiado largo.',400);
 if(paymentMethod!=='transfer')return fail('Webpay no está habilitado.',400);

 try{
  const terms=await currentTerms();
  if(f.get('terms')!=='on')return fail('Debes aceptar los términos y condiciones.',400);
  if(field('termsId')!==(terms?.id??''))return fail('Los términos y condiciones se actualizaron. Revísalos y acéptalos nuevamente.',409);
  const plan=await prisma.plan.findUnique({where:{id:planId}});
  if(!plan||!plan.active)return fail('El plan no está disponible.',409);
  if(classIds.length!==plan.slots||starts.length!==plan.slots)return fail('Elige todos los horarios de tu plan.',400);
  if(new Set(classIds).size!==classIds.length)return fail('Elige dos horarios distintos.',400);
  const monthly=plan.classes>1;
  const enrollment=monthly&&f.get('enrollment')==='on';
  const weeks=weeksOf(plan);

  const reservation=await prisma.$transaction(async tx=>{
   // Bloquea las clases (siempre en el mismo orden): las reservas simultáneas esperan su turno y nunca superan el cupo.
   await tx.$queryRaw`SELECT "id" FROM "Class" WHERE "id" IN (${Prisma.join(classIds)}) ORDER BY "id" FOR UPDATE`;
   const classes=await tx.class.findMany({where:{id:{in:classIds}}});
   const seats:{classId:string;date:Date}[]=[];
   for(const [i,classId] of classIds.entries()){
    const c=classes.find(x=>x.id===classId);
    if(!c||c.isClosed)throw new ReservationError('Las inscripciones de este horario están cerradas.');
    if(c.date&&weeks>1)throw new ReservationError('Este curso es de fecha única: resérvalo como clase suelta.');
    if(!upcomingDates(c).includes(starts[i]))throw new ReservationError('La fecha elegida ya no está disponible.');
    const dates=weeklyDates(starts[i],weeks).map(toDate);
    const where={classId,date:{in:dates},reservation:{reservationStatus:'CONFIRMED'}};
    // Se compara también el nombre: un apoderado puede inscribir a varias personas con su cuenta.
    const repeated=await tx.seat.findFirst({where:{...where,reservation:{...where.reservation,userId:user.id,studentName:{equals:studentName,mode:'insensitive'}}}});
    if(repeated)throw new ReservationError('Esta persona ya tiene una reserva en ese horario.');
    const counts=await tx.seat.groupBy({by:['date'],where,_count:{_all:true}});
    if(counts.some(x=>x._count._all>=c.capacity))throw new ReservationError(monthly?'No quedan cupos en todas las fechas del plan. Prueba otra fecha de inicio.':'El último cupo acaba de ocuparse.');
    seats.push(...dates.map(date=>({classId,date})));
   }
   return tx.reservation.create({data:{
    studentName,studentEmail:user.email,studentPhone:user.phone,userId:user.id,bookedAs,termsId:terms?.id,planName:plan.name,enrollment,
    amountClp:plan.priceClp+(enrollment?ENROLLMENT_CLP:0),
    paymentMethod:'TRANSFER',seats:{create:seats},
   }});
  },{isolationLevel:'ReadCommitted',maxWait:10000,timeout:10000});
  return NextResponse.json({id:reservation.id});
 }catch(e){
  if(e instanceof ReservationError)return fail(e.message,409);
  console.error('Error al crear la reserva',e);
  return fail('No se pudo completar la reserva. Inténtalo nuevamente.',500);
 }
}
