import {prisma} from '@/lib/prisma';
import {ClassView,DAYS,EMAIL,INSTAGRAM,MAPS_URL,upcomingDates} from '@/lib/academy';
import {loadTaken} from '@/lib/seats';
import Icon from './icon-set';
import SiteHeader,{Wordmark} from './site-header';
import Booking from './booking';
import Notices from './notices';
import PostCard,{POST_CARD} from './post-card';
import {currentNotices} from '@/lib/notices';
import {currentUser} from '@/lib/user-auth';
import {currentTerms} from '@/lib/terms';

export const dynamic='force-dynamic';

const minutes=(start:string,end:string)=>{const m=(t:string)=>{const [h,x]=t.split(':').map(Number);return h*60+x;};return m(end)-m(start);};

export default async function Home({searchParams}:{searchParams:Promise<{reservar?:string|string[];clase?:string|string[]}>}){
 const {reservar,clase}=await searchParams;
 const [rows,plans,teachers,taken,posts,notices,user,terms]=await Promise.all([
  prisma.class.findMany({include:{teacher:true},orderBy:{startTime:'asc'}}),
  prisma.plan.findMany({where:{active:true},orderBy:{priceClp:'asc'},select:{id:true,name:true,classes:true,slots:true,priceClp:true}}),
  prisma.teacher.findMany(),
  loadTaken(),
  prisma.post.findMany({where:{published:true},orderBy:{publishedAt:'desc'},take:3,select:POST_CARD}),
  currentNotices(),
  currentUser(),
  currentTerms(),
 ]);
 const classes:ClassView[]=rows.map(c=>({id:c.id,title:c.title,description:c.description,day:c.day,startTime:c.startTime,minutes:minutes(c.startTime,c.endTime),capacity:c.capacity,closed:c.isClosed,single:c.date!==null,teacher:{id:c.teacher.id,name:c.teacher.name,color:c.teacher.color},dates:upcomingDates(c)}))
  .filter(c=>!c.single||c.dates.length>0) // los de fecha única desaparecen cuando ya pasaron
  .sort((a,b)=>DAYS.indexOf(a.day)-DAYS.indexOf(b.day));
 // Las profes aparecen en el orden de su primera clase de la semana.
 const first=(id:string)=>{const i=classes.findIndex(c=>c.teacher.id===id);return i<0?classes.length:i;};
 const staff=teachers.map(t=>({id:t.id,name:t.name,bio:t.bio,color:t.color})).sort((a,b)=>first(a.id)-first(b.id));
 // Reserva que quedó pendiente mientras la persona ingresaba a su cuenta.
 const chosen=plans.find(p=>p.id===reservar);
 const open=chosen?{planId:chosen.id,classId:classes.find(c=>c.id===clase&&!c.closed)?.id}:null;
 const phone=process.env.WHATSAPP_NUMBER??'';
 const hasPhone=/^\d{8,15}$/.test(phone);

 return <>
  <SiteHeader news={posts.length>0} signedIn={user!==null}/>
  <main>
   <section className="hero"><div className="wrap hero-content">
    <span className="hero-location"><Icon name="pin" size={15}/> CONCEPCIÓN, CHILE</span>
    <h1>EL K-POP<br/>SE <em>BAILA.</em></h1>
    <p>Aprende tus coreografías favoritas en Queendom Academy. Clases para niños, adolescentes y adultos en el centro de Conce.</p>
    <div className="hero-actions"><a className="button" href="#horarios">Ver horarios</a><a className="button secondary" href="#planes">Conocer planes</a></div>
   </div></section>
   <div className="info-strip"><div className="wrap strip-grid">
    <span><Icon name="music"/> Clases de K-pop</span>
    <span><Icon name="clock"/> 60 min por clase</span>
    <span><Icon name="users"/> {staff.length} profes</span>
    <a href={MAPS_URL} target="_blank" rel="noreferrer"><Icon name="pin"/> Centro de Concepción</a>
   </div></div>
   <Booking classes={classes} plans={plans} teachers={staff} taken={taken} account={user&&{name:`${user.firstName} ${user.lastName}`,email:user.email,phone:user.phone}} termsId={terms?.id??null} open={open}/>
   {posts.length>0&&<section className="plans-section" id="novedades"><div className="wrap section">
    <div className="section-intro"><div><h2>NOVEDADES</h2><p>Noticias y eventos de la academia.</p></div><a href="/blog" className="text-link">Ver todas</a></div>
    <div className="post-grid">{posts.map(p=><PostCard key={p.slug} post={p}/>)}</div>
   </div></section>}
   <Notices notices={notices}/>
  </main>
  <footer id="contacto"><div className="wrap footer-grid">
   <div><Wordmark/><p>Academia de baile K-pop en Concepción.</p><a href="/terminos">Términos y condiciones</a></div>
   <div><h3>Visítanos</h3><a href={MAPS_URL} target="_blank" rel="noreferrer">Barros Arana 541, 3er piso<br/>Galería Irazábal, Concepción</a></div>
   <div><h3>Hablemos</h3>
    {hasPhone&&<a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">WhatsApp +{phone.replace(/^(56)(9)(\d{4})(\d{4})$/,'$1 $2 $3 $4')}</a>}
    <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
    <a href={`https://www.instagram.com/${INSTAGRAM}/`} target="_blank" rel="noreferrer"><Icon name="camera" size={16}/> @{INSTAGRAM}</a>
   </div>
   <div><h3>Reservas</h3><a href="/pago">Consultar mi reserva</a><a href="/admin">Gestión de la academia</a></div>
  </div></footer>
 </>;
}
