'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {Prisma} from '@prisma/client';
import {prisma} from '@/lib/prisma';
import {DAYS,MANAGED_DATES,dateLabel,dayOf,santiagoNow,upcomingDates,weeklyDates} from '@/lib/academy';
import {toDate,toIso} from '@/lib/seats';
import {ManageError,Result,attempt} from '@/lib/manage';
import {checkPassword,createSession,destroySession,recordFailure,requireAdmin,tooManyFailures} from '@/lib/admin-auth';


const refresh=()=>revalidatePath('/admin','layout');
const TX={isolationLevel:'ReadCommitted',maxWait:10000,timeout:10000} as const;
const lockClass=(tx:Prisma.TransactionClient,id:string)=>tx.$queryRaw`SELECT "id" FROM "Class" WHERE "id" = ${id} FOR UPDATE`;
const lockReservation=(tx:Prisma.TransactionClient,id:string)=>tx.$queryRaw`SELECT "id" FROM "Reservation" WHERE "id" = ${id} FOR UPDATE`;

export async function login(form:FormData){
 if(tooManyFailures())redirect('/admin/login?error=limit');
 if(!checkPassword(String(form.get('password')??''))){
  recordFailure();
  redirect('/admin/login?error=invalid');
 }
 await createSession();
 redirect('/admin');
}

export async function logout(){
 await destroySession();
 redirect('/admin/login');
}

export async function setClosed(id:string,isClosed:boolean){
 await requireAdmin();
 await prisma.class.update({where:{id:String(id)},data:{isClosed:isClosed===true}});
 refresh();
}

export async function setPaid(id:string,paid:boolean){
 await requireAdmin();
 await prisma.reservation.update({where:{id:String(id)},data:{paymentStatus:paid===true?'PAID':'PENDING'}});
 refresh();
}

// Crea un curso (id null) o guarda los cambios de uno existente.
export async function saveCourse(id:string|null,form:FormData):Promise<Result>{
 await requireAdmin();
 const field=(name:string)=>String(form.get(name)??'').trim();
 const title=field('title').replace(/\s+/g,' ');
 const description=field('description');
 const teacherId=field('teacherId');
 const single=field('kind')==='single';
 const iso=field('date');
 const startTime=field('startTime');
 const endTime=field('endTime');
 const capacity=Number(field('capacity'));
 const time=/^([01]\d|2[0-3]):[0-5]\d$/;

 if(!title||title.length>80)return {error:'Escribe un nombre de hasta 80 caracteres.'};
 if(description.length>500)return {error:'La descripción puede tener hasta 500 caracteres.'};
 if(single&&(!/^\d{4}-\d{2}-\d{2}$/.test(iso)||Number.isNaN(toDate(iso).getTime())||toIso(toDate(iso))!==iso))return {error:'Elige una fecha válida.'};
 if(!single&&!DAYS.includes(field('day')))return {error:'Elige el día de la semana.'};
 if(!time.test(startTime)||!time.test(endTime))return {error:'Elige la hora de inicio y de término.'};
 if(endTime<=startTime)return {error:'La hora de término debe ser posterior a la de inicio.'};
 if(!Number.isInteger(capacity)||capacity<1||capacity>200)return {error:'Los cupos deben ser un número entre 1 y 200.'};
 const day=single?dayOf(iso):field('day');
 const date=single?toDate(iso):null;

 const saved=await attempt(()=>prisma.$transaction(async tx=>{
  if(!await tx.teacher.findUnique({where:{id:teacherId}}))throw new ManageError('Elige una profe.');
  const data={title,description,teacherId,day,date,startTime,endTime,capacity,isClosed:form.get('open')!=='on'};
  const today=santiagoNow().date;
  if(id===null){
   if(single&&!upcomingDates({day,startTime,date}).length)throw new ManageError('La fecha y hora del curso ya pasaron.');
   return (await tx.class.create({data})).id;
  }
  await lockClass(tx,String(id));
  const old=await tx.class.findUnique({where:{id:String(id)}});
  if(!old)throw new ManageError('El curso ya no existe.');
  const moved=old.day!==day||(old.date?toIso(old.date):'')!==(single?iso:'');
  if(moved&&single&&iso<today)throw new ManageError('La fecha del curso ya pasó.');
  const booked=await tx.seat.groupBy({by:['date'],where:{classId:old.id,date:{gte:toDate(today)},reservation:{reservationStatus:'CONFIRMED'}},_count:{_all:true}});
  if(moved&&booked.length)throw new ManageError('El curso tiene inscritos en fechas próximas. Cámbialos a otro curso o cancela sus reservas antes de modificar el día o la fecha.');
  const full=booked.find(b=>b._count._all>capacity);
  if(full)throw new ManageError(`No puedes bajar los cupos a ${capacity}: hay ${full._count._all} inscritos el ${dateLabel(toIso(full.date))}.`);
  await tx.class.update({where:{id:old.id},data});
  return old.id;
 },TX));
 if('error' in saved)return saved;
 refresh();
 if(id===null)redirect(`/admin/cursos/${saved.value}`);
 return {ok:'Cambios guardados.'};
}

export async function deleteCourse(id:string):Promise<Result>{
 await requireAdmin();
 const done=await attempt(()=>prisma.$transaction(async tx=>{
  await lockClass(tx,String(id));
  if(await tx.seat.count({where:{classId:String(id)}}))throw new ManageError('Este curso tiene reservas en su historial y no se puede eliminar. Puedes cerrarlo.');
  await tx.class.deleteMany({where:{id:String(id)}});
 },TX));
 if('error' in done)return done;
 refresh();
 redirect('/admin');
}

// Anula la reserva completa y libera sus cupos. Se conserva en el historial.
export async function cancelReservation(id:string):Promise<Result>{
 await requireAdmin();
 const done=await attempt(async()=>{
  const r=await prisma.reservation.updateMany({where:{id:String(id),reservationStatus:'CONFIRMED'},data:{reservationStatus:'CANCELLED'}});
  if(!r.count)throw new ManageError('La reserva ya estaba cancelada o no existe.');
 });
 if('error' in done)return done;
 refresh();
 return {ok:'Reserva cancelada.'};
}

// Pasa una fecha (o todas las que quedan desde hoy) de un curso a otro curso o a otra fecha.
export async function moveReservation(id:string,fromClassId:string,form:FormData):Promise<Result>{
 await requireAdmin();
 const what=String(form.get('what')??'');
 const classId=String(form.get('classId')??'');
 const start=String(form.get('date')??'');
 const done=await attempt(()=>prisma.$transaction(async tx=>{
  await lockReservation(tx,String(id));
  const r=await tx.reservation.findUnique({where:{id:String(id)},include:{seats:true}});
  if(!r||r.reservationStatus!=='CONFIRMED')throw new ManageError('La reserva está cancelada o no existe.');
  const today=santiagoNow().date;
  const moving=r.seats.filter(s=>s.classId===fromClassId&&(what==='rest'?toIso(s.date)>=today:toIso(s.date)===what));
  if(!moving.length)throw new ManageError('Esas fechas ya no están en la reserva. Recarga la página.');

  await lockClass(tx,classId);
  const c=await tx.class.findUnique({where:{id:classId}});
  if(!c)throw new ManageError('Elige el curso de destino.');
  if(c.date&&moving.length>1)throw new ManageError('El curso de destino es de fecha única: cambia las fechas una por una.');
  if(!upcomingDates(c,MANAGED_DATES).includes(start))throw new ManageError('Elige una fecha disponible.');
  const dates=weeklyDates(start,moving.length);
  if(r.seats.some(s=>!moving.includes(s)&&s.classId===c.id&&dates.includes(toIso(s.date))))throw new ManageError('La reserva ya incluye ese curso en esa fecha.');
  const others=await tx.seat.groupBy({by:['date'],where:{classId:c.id,date:{in:dates.map(toDate)},reservationId:{not:r.id},reservation:{reservationStatus:'CONFIRMED'}},_count:{_all:true}});
  const full=others.find(o=>o._count._all>=c.capacity);
  if(full)throw new ManageError(`No quedan cupos el ${dateLabel(toIso(full.date))}.`);

  await tx.seat.deleteMany({where:{reservationId:r.id,OR:moving.map(s=>({classId:s.classId,date:s.date}))}});
  await tx.seat.createMany({data:dates.map(d=>({reservationId:r.id,classId:c.id,date:toDate(d)}))});
 },TX));
 if('error' in done)return done;
 refresh();
 redirect(`/admin/reservas/${String(id)}?cambio=1`);
}

// Agrega una profe (id null) o guarda los cambios de una existente.
export async function saveTeacher(id:string|null,form:FormData):Promise<Result>{
 await requireAdmin();
 const name=String(form.get('name')??'').trim().replace(/\s+/g,' ').replace(/^profe /i,'');
 const bio=String(form.get('bio')??'').trim();
 const color=String(form.get('color')??'');
 if(!name||name.length>60)return {error:'Escribe un nombre de hasta 60 caracteres.'};
 if(bio.length>160)return {error:'La especialidad puede tener hasta 160 caracteres.'};
 if(!/^#[0-9a-f]{6}$/i.test(color))return {error:'Elige un color válido.'};
 const saved=await attempt(async()=>{
  if(await prisma.teacher.findFirst({where:{name:{equals:name,mode:'insensitive'},...(id===null?{}:{id:{not:String(id)}})}}))throw new ManageError('Ya existe una profe con ese nombre.');
  if(id===null)return (await prisma.teacher.create({data:{name,bio,color}})).id;
  const r=await prisma.teacher.updateMany({where:{id:String(id)},data:{name,bio,color}});
  if(!r.count)throw new ManageError('Esta profe ya no existe.');
  return String(id);
 });
 if('error' in saved)return saved;
 refresh();
 if(id===null)redirect('/admin#profes');
 return {ok:'Cambios guardados.'};
}

export async function deleteTeacher(id:string):Promise<Result>{
 await requireAdmin();
 const done=await attempt(async()=>{
  if(await prisma.class.count({where:{teacherId:String(id)}}))throw new ManageError('Tiene cursos asignados. Asígnalos a otra persona antes de eliminarla.');
  await prisma.teacher.deleteMany({where:{id:String(id)}});
 });
 if('error' in done)return done;
 refresh();
 redirect('/admin#profes');
}
