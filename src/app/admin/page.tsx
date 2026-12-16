import {prisma} from '@/lib/prisma';
import {requireAdmin} from '@/lib/admin-auth';
import {DAYS,clp,dateLabel,seatsLeft,upcomingDates} from '@/lib/academy';
import {loadTaken,toIso} from '@/lib/seats';
import {longDate} from '@/lib/content';
import {formatRut} from '@/lib/account';
import {currentTerms} from '@/lib/terms';
import {noticeStatus} from '@/lib/notices';
import {logout,setClosed,setPaid} from './actions';
import {setNoticeActive} from './content-actions';

export const dynamic='force-dynamic';
export const metadata={title:'Gestión | Queendom Academy',robots:{index:false,follow:false}};

export default async function Admin(){
 await requireAdmin();
 const [teachers,all,classes,taken,posts,notices,users,terms]=await Promise.all([
  prisma.teacher.findMany({orderBy:{name:'asc'}}),
  prisma.reservation.findMany({include:{user:{select:{firstName:true,lastName:true}},seats:{include:{class:true},orderBy:{date:'asc'}}},orderBy:{createdAt:'desc'}}),
  prisma.class.findMany({include:{teacher:true},orderBy:{startTime:'asc'}}),
  loadTaken(),
  prisma.post.findMany({orderBy:{createdAt:'desc'},select:{id:true,title:true,published:true,publishedAt:true}}),
  prisma.notice.findMany({orderBy:{createdAt:'desc'}}),
  prisma.user.findMany({orderBy:[{lastName:'asc'},{firstName:'asc'}],select:{id:true,firstName:true,lastName:true,rut:true,email:true,phone:true,_count:{select:{reservations:true}}}}),
  currentTerms(),
 ]);
 classes.sort((a,b)=>DAYS.indexOf(a.day)-DAYS.indexOf(b.day));
 const active=all.filter(r=>r.reservationStatus==='CONFIRMED');
 const pending=active.filter(r=>r.paymentStatus!=='PAID');
 const next=classes.map(c=>{const date=upcomingDates(c)[0] as string|undefined;return {c,date,left:date?seatsLeft(c,date,1,taken):0};});
 const stats=teachers.map(t=>({
  id:t.id,name:t.name,
  courses:classes.filter(c=>c.teacherId===t.id).length,
  bookings:active.filter(r=>r.seats.some(s=>s.class.teacherId===t.id)).length,
  full:next.filter(n=>n.c.teacherId===t.id&&n.date&&n.left===0).length,
 })).sort((a,b)=>b.bookings-a.bookings);

 return <main className="wrap simple-page">
  <div className="section-intro"><a href="/" className="text-link">Volver a Queendom Academy</a><form action={logout}><button className="button outline">Cerrar sesión</button></form></div>
  <h1>GESTIÓN DE QUEENDOM</h1>
  <nav className="admin-nav" aria-label="Secciones">{[['cursos','Cursos'],['reservas','Reservas'],['usuarios','Usuarios'],['profes','Profes'],['publicaciones','Publicaciones'],['avisos','Avisos'],['terminos','Términos']].map(([id,label])=><a key={id} className="text-link" href={`#${id}`}>{label}</a>)}</nav>
  <div className="admin-metrics">
   <div><span>Reservas activas</span><strong>{active.length}</strong></div>
   <div><span>Pagos pendientes</span><strong>{pending.length}</strong></div>
   <div><span>Por confirmar</span><strong>{clp(pending.reduce((n,r)=>n+r.amountClp,0))}</strong></div>
  </div>

  <div className="admin-bar" id="cursos"><h2 className="admin-heading">Cursos</h2><a className="button" href="/admin/cursos/nuevo">Crear curso</a></div>
  <div className="admin-course-grid">{next.map(({c,date,left})=><div className="panel" key={c.id}>
   <h3>{c.day} {c.startTime} · {c.title}</h3>
   <p>Profe {c.teacher.name} · {c.date?`solo el ${dateLabel(toIso(c.date))}`:'semanal'} · {c.isClosed?'cerrado':'abierto'}</p>
   <p>{date?`${c.capacity-left} de ${c.capacity} inscritos el ${dateLabel(date)}`:'Este curso ya se realizó'}</p>
   <div className="actions"><a className="button outline" href={`/admin/cursos/${c.id}`}>Inscritos y edición</a><form action={setClosed.bind(null,c.id,!c.isClosed)}><button className="button outline">{c.isClosed?'Abrir':'Cerrar'}</button></form></div>
  </div>)}</div>

  <h2 className="admin-heading" id="reservas">Reservas</h2>
  {all.length?<div className="ranking-scroll"><table className="ranking wide"><thead><tr><th>Alumno/a</th><th>Contacto</th><th>Clases</th><th>Plan</th><th>Pago</th><th></th></tr></thead><tbody>{all.map(r=>{
   const paid=r.paymentStatus==='PAID';
   const ok=r.reservationStatus==='CONFIRMED';
   return <tr key={r.id}><td>{r.studentName}{r.bookedAs==='GUARDIAN'&&r.user&&<><br/>Apoderado/a: {r.user.firstName} {r.user.lastName}</>}{!ok&&<><br/><span className="error">Cancelada</span></>}</td><td>{r.studentEmail}<br/>{r.studentPhone}</td><td>{[...new Map(r.seats.map(s=>[s.classId,r.seats.filter(x=>x.classId===s.classId)])).values()].map(g=><div key={g[0].classId}>{g[0].class.day} {g[0].class.startTime} · {g[0].class.title}<br/>{g.map(s=>dateLabel(toIso(s.date))).join(', ')}</div>)}</td><td>{r.planName}<br/>{clp(r.amountClp)}</td><td>{paid?'Confirmado':'Pendiente'}{ok&&<form action={setPaid.bind(null,r.id,!paid)}><button className="link-button">{paid?'Marcar pendiente':'Confirmar pago'}</button></form>}</td><td><a className="text-link" href={`/admin/reservas/${r.id}`}>{ok?'Cambiar o cancelar':'Ver'}</a></td></tr>;
  })}</tbody></table></div>:<p className="admin-note">Todavía no hay reservas.</p>}

  <h2 className="admin-heading" id="usuarios">Usuarios</h2>
  {users.length?<div className="ranking-scroll"><table className="ranking wide"><thead><tr><th>Nombre</th><th>RUT</th><th>Contacto</th><th>Reservas</th><th></th></tr></thead><tbody>{users.map(x=><tr key={x.id}><td>{x.firstName} {x.lastName}</td><td>{formatRut(x.rut)}</td><td>{x.email}<br/>{x.phone}</td><td>{x._count.reservations}</td><td><a className="text-link" href={`/admin/usuarios/${x.id}`}>Ver</a></td></tr>)}</tbody></table></div>:<p className="admin-note">Todavía no hay usuarios registrados.</p>}

  <div className="admin-bar" id="profes"><h2 className="admin-heading">Profes</h2><a className="button" href="/admin/profes/nueva">Agregar profe</a></div>
  <div className="ranking-scroll"><table className="ranking"><thead><tr><th>Profe</th><th>Cursos</th><th>Reservas</th><th>Cursos llenos (próxima fecha)</th><th></th></tr></thead><tbody>{stats.map(s=><tr key={s.id}><td>{s.name}</td><td>{s.courses}</td><td>{s.bookings}</td><td>{s.full}</td><td><a className="text-link" href={`/admin/profes/${s.id}`}>Editar</a></td></tr>)}</tbody></table></div>

  <div className="admin-bar" id="publicaciones"><h2 className="admin-heading">Publicaciones</h2><a className="button" href="/admin/publicaciones/nueva">Nueva publicación</a></div>
  {posts.length?<div className="ranking-scroll"><table className="ranking"><thead><tr><th>Título</th><th>Estado</th><th></th></tr></thead><tbody>{posts.map(p=><tr key={p.id}><td>{p.title}</td><td>{p.published&&p.publishedAt?`Publicada el ${longDate(p.publishedAt)}`:'Borrador'}</td><td><a className="text-link" href={`/admin/publicaciones/${p.id}`}>Editar</a></td></tr>)}</tbody></table></div>:<p className="admin-note">Todavía no hay publicaciones.</p>}

  <div className="admin-bar" id="avisos"><h2 className="admin-heading">Avisos flotantes</h2><a className="button" href="/admin/avisos/nuevo">Crear aviso</a></div>
  {notices.length?<div className="ranking-scroll"><table className="ranking"><thead><tr><th>Título</th><th>Estado</th><th></th><th></th></tr></thead><tbody>{notices.map(n=><tr key={n.id}><td>{n.title}</td><td>{noticeStatus(n)}</td><td><form action={setNoticeActive.bind(null,n.id,!n.active)}><button className="link-button">{n.active?'Pausar':'Activar'}</button></form></td><td><a className="text-link" href={`/admin/avisos/${n.id}`}>Editar</a></td></tr>)}</tbody></table></div>:<p className="admin-note">Todavía no hay avisos.</p>}

  <div className="admin-bar" id="terminos"><h2 className="admin-heading">Términos y condiciones</h2><a className="button" href="/admin/terminos">{terms?'Editar':'Escribir términos'}</a></div>
  <p className="admin-note">{terms?`Vigentes desde el ${longDate(terms.createdAt)}.`:'Aún no hay términos publicados. Las reservas ya piden aceptarlos, así que publica el texto cuanto antes.'}</p>
 </main>;
}
