'use client';
import {useState} from 'react';
import {DAYS,Taken,dateLabel,seatsLeft} from '@/lib/academy';
import {Result} from '@/lib/manage';
import {Message,useAction} from '../action-form';
import {cancelReservation,deleteCourse,deleteTeacher,moveReservation,saveCourse,saveTeacher} from './actions';

type Course={id:string;title:string;description:string;teacherId:string;day:string;date:string|null;startTime:string;endTime:string;capacity:number;closed:boolean};
export function CourseForm({course,teachers,today}:{course:Course|null;teachers:{id:string;name:string}[];today:string}){
 const {pending,result,run}=useAction();
 const [single,setSingle]=useState(!!course?.date);
 return <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(()=>saveCourse(course?.id??null,f));}}>
  <label>Nombre del curso<input name="title" required maxLength={80} placeholder="K-pop Teens" defaultValue={course?.title}/></label>
  <label>Profe<select name="teacherId" required defaultValue={course?.teacherId??''}><option value="">Elige una profe</option>{teachers.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
  <div className="form-pair">
   <label>Frecuencia<select name="kind" value={single?'single':'weekly'} onChange={e=>setSingle(e.target.value==='single')}><option value="weekly">Todas las semanas</option><option value="single">Fecha única</option></select></label>
   {single
    ?<label key="date">Fecha<input name="date" type="date" required min={course?.date&&course.date<today?course.date:today} defaultValue={course?.date??''}/></label>
    :<label key="day">Día<select name="day" required defaultValue={course&&!course.date?course.day:''}><option value="">Elige un día</option>{DAYS.map(d=><option key={d}>{d}</option>)}</select></label>}
  </div>
  <div className="form-trio">
   <label>Hora de inicio<input name="startTime" type="time" required defaultValue={course?.startTime}/></label>
   <label>Hora de término<input name="endTime" type="time" required defaultValue={course?.endTime}/></label>
   <label>Cupos por fecha<input name="capacity" type="number" min={1} max={200} required defaultValue={course?.capacity??8}/></label>
  </div>
  <label>Descripción<textarea name="description" maxLength={500} defaultValue={course?.description}/></label>
  <label className="check-label"><input type="checkbox" name="open" defaultChecked={!course?.closed} key={String(course?.closed)}/> Inscripciones abiertas</label>
  {course&&<small>Si cambias la hora, avisa a los inscritos: el sistema no les envía mensajes.</small>}
  <Message result={result}/>
  <button className="button" disabled={pending}>{pending?'Guardando…':course?'Guardar cambios':'Crear curso'}</button>
 </form>;
}

type TeacherData={id:string;name:string;bio:string;color:string};
export function TeacherForm({teacher}:{teacher:TeacherData|null}){
 const {pending,result,run}=useAction();
 return <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(()=>saveTeacher(teacher?.id??null,f));}}>
  <label>Nombre<input name="name" required maxLength={60} placeholder="Dani" defaultValue={teacher?.name}/></label>
  <label>Especialidad<input name="bio" maxLength={160} placeholder="K-pop Kids, Teens y Girlgroup" defaultValue={teacher?.bio}/></label>
  <label>Color en la web<input name="color" type="color" defaultValue={teacher?.color??'#f954b3'}/></label>
  <Message result={result}/>
  <button className="button" disabled={pending}>{pending?'Guardando…':teacher?'Guardar cambios':'Agregar profe'}</button>
 </form>;
}

export function Confirm({label,question,yes,action}:{label:string;question:string;yes:string;action:()=>Promise<Result>}){
 const {pending,result,run}=useAction();
 const [asking,setAsking]=useState(false);
 return <>
  {asking?<><p>{question}</p><div className="actions">
   <button type="button" className="button danger" disabled={pending} onClick={()=>{setAsking(false);run(action);}}>{yes}</button>
   <button type="button" className="button outline" onClick={()=>setAsking(false)}>Volver</button>
  </div></>:<button type="button" className="button danger" disabled={pending} onClick={()=>setAsking(true)}>{pending?'Procesando…':label}</button>}
  <Message result={result}/>
 </>;
}
export const DeleteCourse=({id}:{id:string})=><Confirm label="Eliminar curso" question="¿Eliminar este curso? No se puede deshacer." yes="Sí, eliminar" action={()=>deleteCourse(id)}/>;
export const DeleteTeacher=({id}:{id:string})=><Confirm label="Eliminar profe" question="¿Eliminar a esta profe? No se puede deshacer." yes="Sí, eliminar" action={()=>deleteTeacher(id)}/>;
export const CancelReservation=({id,paid}:{id:string;paid:boolean})=><Confirm label="Cancelar reserva" question={`Se anulará la reserva completa y se liberarán todos sus cupos. No se puede deshacer.${paid?' El pago está confirmado: si corresponde devolver dinero, debes hacerlo aparte.':''}`} yes="Sí, cancelar reserva" action={()=>cancelReservation(id)}/>;

export type Target={id:string;label:string;capacity:number;single:boolean;dates:string[]};
export function MoveForm({reservationId,fromClassId,seats,upcoming,targets,taken}:{reservationId:string;fromClassId:string;seats:string[];upcoming:number;targets:Target[];taken:Taken}){
 const {pending,result,run}=useAction();
 const [what,setWhat]=useState(upcoming>1?'rest':seats[0]);
 const [classId,setClassId]=useState('');
 const [date,setDate]=useState('');
 const weeks=what==='rest'?upcoming:1;
 const target=targets.find(t=>t.id===classId);
 const reset=()=>{setClassId('');setDate('');};
 return <form onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(()=>moveReservation(reservationId,fromClassId,f));}}>
  <label>Qué cambiar<select name="what" value={what} onChange={e=>{setWhat(e.target.value);reset();}}>
   {upcoming>1&&<option value="rest">Todas las fechas desde hoy ({upcoming})</option>}
   {seats.map(d=><option key={d} value={d}>Solo el {dateLabel(d)}</option>)}
  </select></label>
  <div className="form-pair">
   <label>Curso de destino<select name="classId" required value={classId} onChange={e=>{setClassId(e.target.value);setDate('');}}>
    <option value="">Elige un curso</option>
    {targets.map(t=><option key={t.id} value={t.id} disabled={t.single&&weeks>1}>{t.label}</option>)}
   </select></label>
   <label>{weeks>1?'Desde el':'Fecha'}<select name="date" required disabled={!target} value={date} onChange={e=>setDate(e.target.value)}>
    <option value="">Elige una fecha</option>
    {target?.dates.map(d=>{const left=seatsLeft(target,d,weeks,taken);return <option key={d} value={d} disabled={!left}>{dateLabel(d)} · {left?`${left} ${left===1?'cupo':'cupos'}`:'completa'}</option>;})}
   </select></label>
  </div>
  <Message result={result}/>
  <button className="button" disabled={pending}>{pending?'Guardando…':'Cambiar reserva'}</button>
 </form>;
}
