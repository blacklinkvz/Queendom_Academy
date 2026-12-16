'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {ADDRESS,ClassView,ENROLLMENT_CLP,PlanView,Taken,clp,dateLabel,seatsLeft,weeksOf} from '@/lib/academy';
import Icon,{IconName} from './icon-set';
import Modal from './modal';

export type Account={name:string;email:string;phone:string};
type Teacher={id:string;name:string;bio:string;color:string};
type Slot={classId:string;date:string};
type View={kind:'detail';c:ClassView}|{kind:'form';planId:string;classId?:string};

const EMPTY:Slot={classId:'',date:''};
const style=(c:ClassView)=>c.title.replace(/^K-pop /,'');

export default function Booking({classes,plans,teachers,taken,account,termsId,open}:{classes:ClassView[];plans:PlanView[];teachers:Teacher[];taken:Taken;account:Account|null;termsId:string|null;open:{planId:string;classId?:string}|null}){
 const days=[...new Set(classes.map(c=>c.day))];
 const [day,setDay]=useState(days[0]);
 const [view,setView]=useState<View|null>(open?{kind:'form',...open}:null);
 const close=()=>{
  setView(null);
  // Quita la reserva pendiente de la dirección para que no se reabra al recargar.
  if(new URLSearchParams(location.search).has('reservar'))history.replaceState(null,'','/');
 };
 const seatText=(c:ClassView)=>{
  if(c.closed||!c.dates.length)return 'Inscripciones cerradas';
  const n=seatsLeft(c,c.dates[0],1,taken);
  if(c.single)return `Solo el ${dateLabel(c.dates[0])} · ${n===0?'completo':`${n} ${n===1?'cupo':'cupos'}`}`;
  return n===0?'Próxima fecha completa':`${n} ${n===1?'cupo':'cupos'} en la próxima fecha`;
 };
 const reserve=(c:ClassView)=>setView({kind:'form',planId:plans[0].id,classId:c.id});
 const detail=(c:ClassView)=>setView({kind:'detail',c});

 return <>
  <section className="wrap section" id="horarios">
   <div className="section-intro"><div><h2>HORARIOS DE CLASES</h2><p>Elige un día y encuentra tu próxima clase.</p></div><a href="/cuenta" className="text-link">Ver mis reservas</a></div>
   <div className="day-list" role="group" aria-label="Día de la semana">{days.map(d=><button key={d} aria-pressed={d===day} className={d===day?'day active':'day'} onClick={()=>setDay(d)}>{d}</button>)}</div>
   <div className="class-list">{classes.filter(c=>c.day===day).map(c=><article className="class-row" key={c.id}>
    <div className="time"><strong>{c.startTime}</strong><span>{c.minutes} min</span></div>
    <div className="class-name"><h3>{c.title}</h3><button className="teacher-label" onClick={()=>detail(c)}><span style={{background:c.teacher.color}}/>Profe {c.teacher.name}</button><small className="seat-label">{seatText(c)}</small></div>
    <p className="class-description">{c.description}</p>
    <div className="class-actions"><button className="link-button" onClick={()=>detail(c)}>Ver detalle</button><button className="button outline" disabled={c.closed||!plans.length} onClick={()=>reserve(c)}>Reservar</button></div>
   </article>)}</div>
  </section>

  <section className="plans-section" id="planes"><div className="wrap section">
   <div className="section-intro"><div><h2>PLANES Y PRECIOS</h2><p>Ven a probar una clase o elige un plan mensual.</p></div></div>
   <div className="plans-grid">{plans.map(p=>{
    const monthly=p.classes>1;
    const icon:IconName=!monthly?'music':p.slots===1?'calendar':'sparkles';
    const featured=monthly&&p.slots===1;
    return <article key={p.id} className={featured?'plan-card featured':'plan-card'}>
     <div className="plan-icon"><Icon name={icon} size={22}/></div>
     <h3>{p.name}</h3>
     <div className="price">{clp(p.priceClp)} <small>/ {monthly?'mes':'clase'}</small></div>
     <p><Icon name="check" size={17}/>{p.classes} {p.classes===1?'clase':'clases'} de 60 minutos</p>
     <p><Icon name="check" size={17}/>{!monthly?'Elige una fecha y un horario':p.slots===1?'Elige un horario semanal':'Elige dos horarios semanales'}</p>
     <button className={featured?'button':'button outline'} onClick={()=>setView({kind:'form',planId:p.id})}>Elegir {monthly?'plan':'clase'}</button>
    </article>;
   })}</div>
   <p className="price-note">Matrícula para alumnos nuevos en planes mensuales · {clp(ENROLLMENT_CLP)}</p>
  </div></section>

  <section className="wrap section" id="profes">
   <div className="section-intro"><div><h2>CONOCE A TUS PROFES</h2><p>Descubre qué clases hace cada profe y en qué horarios.</p></div></div>
   <div className="teacher-grid">{teachers.map(t=><article className="teacher-card" key={t.id} style={{borderTopColor:t.color}}>
    <span className="teacher-initial" style={{color:t.color}}>{t.name[0]}</span>
    <div><h3>Profe {t.name}</h3><p>{t.bio}</p></div>
    <div className="teacher-times">{!classes.some(c=>c.teacher.id===t.id)&&<p>Horarios por confirmar</p>}{classes.filter(c=>c.teacher.id===t.id).map(c=><button className="link-button" key={c.id} onClick={()=>detail(c)}>{c.day} {c.startTime} · {style(c)}</button>)}</div>
   </article>)}</div>
  </section>

  {view&&<Modal key={view.kind} title={view.kind==='detail'?view.c.title:'Reserva tu clase'} onClose={close}>
   {view.kind==='detail'?<>
    <span className="teacher-label"><span style={{background:view.c.teacher.color}}/>Profe {view.c.teacher.name}</span>
    <p>{view.c.description}</p>
    <p><strong>{view.c.day} a las {view.c.startTime}</strong> · {view.c.minutes} minutos</p>
    <p>{ADDRESS}.</p>
    <p>{seatText(view.c)}</p>
    <button className="button" disabled={view.c.closed||!plans.length} onClick={()=>reserve(view.c)}>Reservar esta clase</button>
   </>:account?<BookingForm classes={classes} plans={plans} taken={taken} account={account} termsId={termsId} initialPlan={view.planId} initialClass={view.classId}/>:<NeedAccount planId={view.planId} classId={view.classId}/>}
  </Modal>}
 </>;
}

function NeedAccount({planId,classId}:{planId:string;classId?:string}){
 const back=encodeURIComponent(`/?${new URLSearchParams({reservar:planId,...(classId?{clase:classId}:{})})}`);
 return <>
  <p>Para reservar necesitas una cuenta. Después de ingresar, volverás a esta reserva.</p>
  <div className="hero-actions"><a className="button" href={`/registro?volver=${back}`}>Crear cuenta</a><a className="button outline" href={`/ingresar?volver=${back}`}>Ya tengo cuenta</a></div>
 </>;
}

function BookingForm({classes,plans,taken,account,termsId,initialPlan,initialClass}:{classes:ClassView[];plans:PlanView[];taken:Taken;account:Account;termsId:string|null;initialPlan:string;initialClass?:string}){
 const router=useRouter();
 const [planId,setPlanId]=useState(initialPlan);
 const plan=plans.find(p=>p.id===planId)!;
 const weeks=weeksOf(plan);
 const monthly=plan.classes>1;
 // Primera fecha con cupo durante todas las semanas del plan.
 const slotFor=(classId:string,w:number):Slot=>{const c=classes.find(x=>x.id===classId);if(c?.single&&w>1)return EMPTY;return {classId,date:c?.dates.find(d=>seatsLeft(c,d,w,taken)>0)??''};};
 const [slots,setSlots]=useState<Slot[]>([initialClass?slotFor(initialClass,weeks):EMPTY,EMPTY]);
 const [enrollment,setEnrollment]=useState(true);
 const [guardian,setGuardian]=useState(false);
 const [error,setError]=useState('');
 const [sending,setSending]=useState(false);
 const setSlot=(i:number,s:Slot)=>setSlots(slots.map((x,j)=>j===i?s:x));

 function changePlan(id:string){
  setPlanId(id);
  const w=weeksOf(plans.find(p=>p.id===id)!);
  setSlots(slots.map(s=>s.classId?slotFor(s.classId,w):s));
 }
 async function submit(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();
  const data=new FormData(e.currentTarget);
  setSending(true);setError('');
  try{
   const r=await fetch('/api/reservations',{method:'POST',body:data});
   const j=await r.json();
   if(r.ok){router.push(`/pago?codigo=${j.id}`);return;}
   setError(j.error);
   router.refresh(); // actualiza los cupos mostrados
  }catch{setError('No se pudo conectar con el servidor. Inténtalo nuevamente.');}
  setSending(false);
 }

 return <form className="booking-form" onSubmit={submit}>
  <label>Plan<select name="planId" value={planId} onChange={e=>changePlan(e.target.value)}>{plans.map(p=><option key={p.id} value={p.id}>{p.name} · {clp(p.priceClp)}</option>)}</select></label>
  {slots.slice(0,plan.slots).map((s,i)=>{
   const c=classes.find(x=>x.id===s.classId);
   const other=plan.slots>1?slots[1-i].classId:'';
   return <div className="form-pair" key={i}>
    <label>{plan.slots>1?`Horario ${i+1}`:'Horario'}<select name="classId" required value={s.classId} onChange={e=>setSlot(i,slotFor(e.target.value,weeks))}>
     <option value="">Elige tu clase</option>
     {classes.map(x=><option key={x.id} value={x.id} disabled={x.closed||x.id===other||(x.single&&weeks>1)}>{x.day} {x.startTime} · {x.title} · Profe {x.teacher.name}</option>)}
    </select></label>
    <label>{monthly?'Fecha de inicio':'Fecha'}<select name="date" required disabled={!c} value={s.date} onChange={e=>setSlot(i,{...s,date:e.target.value})}>
     <option value="">Elige una fecha</option>
     {c?.dates.map(d=>{const full=seatsLeft(c,d,weeks,taken)===0;return <option key={d} value={d} disabled={full}>{dateLabel(d)}{full?' · completa':''}</option>;})}
    </select></label>
   </div>;
  })}
  {monthly&&<label className="check-label"><input type="checkbox" name="enrollment" checked={enrollment} onChange={e=>setEnrollment(e.target.checked)}/> Incluir matrícula de alumno nuevo · {clp(ENROLLMENT_CLP)}</label>}
  <fieldset><legend>¿Quién reserva?</legend><div className="methods">
   <label className={guardian?'':'selected'}><input type="radio" name="bookedAs" value="STUDENT" checked={!guardian} onChange={()=>setGuardian(false)}/> Soy alumno/a</label>
   <label className={guardian?'selected':''}><input type="radio" name="bookedAs" value="GUARDIAN" checked={guardian} onChange={()=>setGuardian(true)}/> Soy apoderado/a</label>
  </div></fieldset>
  {guardian&&<label>Nombre y apellido del alumno/a<input name="studentName" autoComplete="off" required maxLength={120}/></label>}
  <small>Cuenta: {account.name} · {account.email} · {account.phone}. <a className="text-link" href="/cuenta">Editar mis datos</a></small>
  <fieldset><legend>Método de pago</legend><div className="methods">
   <label className="selected"><input type="radio" name="method" value="transfer" defaultChecked/><Icon name="bank" size={18}/> Transferencia</label>
   <label><input type="radio" name="method" value="webpay" disabled/><Icon name="card" size={18}/> Webpay</label>
  </div></fieldset>
  <div className="total"><span>Total</span><strong>{clp(plan.priceClp+(monthly&&enrollment?ENROLLMENT_CLP:0))}</strong></div>
  <div className="terms"><input type="hidden" name="termsId" value={termsId??''}/><label className="check-label" key={termsId}><input type="checkbox" name="terms" required/> Acepto los términos y condiciones</label><a className="text-link" href="/terminos" target="_blank">Leer términos y condiciones</a></div>
  <small>Tu cupo se reserva al continuar. Si el alumno es menor de edad, debe reservar su apoderado.</small>
  {error&&<p className="error" role="alert">{error}</p>}
  <button className="button" disabled={sending}>{sending?'Reservando…':'Reservar y ver datos de transferencia'}</button>
 </form>;
}
