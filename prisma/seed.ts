import {PrismaClient} from '@prisma/client';
const p=new PrismaClient();

const TEACHERS=[
 {name:'Dani',bio:'K-pop Kids, Teens y Girlgroup',color:'#66d4eb'},
 {name:'Cassie',bio:'K-pop Girlgroup y Adulto',color:'#ed68ba'},
 {name:'Joji',bio:'K-pop Boygroup y Girlgroup Avanzado',color:'#a3c48f'},
 {name:'Anto',bio:'K-pop Boygroup y Adulto',color:'#efca78'},
 {name:'Puppy',bio:'K-pop Girlgroup y Mixto',color:'#f37686'},
 {name:'Shion',bio:'K-pop Mixto, Teens e Inicial',color:'#e7a4b8'},
];
const STYLES:Record<string,string>={
 Teens:'Coreografías K-pop para adolescentes. Practica coordinación, ritmo y expresión en grupo.',
 Kids:'Una clase para niños y niñas con pasos de K-pop, ritmo y movimiento en grupo.',
 Girlgroup:'Aprende coreografías de girl groups de K-pop y trabaja los detalles, la expresión y la musicalidad.',
 'Girlgroup Avanzado':'Coreografías de girl groups con mayor exigencia técnica, transiciones y detalles de ejecución.',
 Boygroup:'Practica coreografías de boy groups con énfasis en energía, precisión y coordinación.',
 Adulto:'Un espacio para personas adultas que quieren aprender coreografías y bailar K-pop en grupo.',
 Mixto:'Explora coreografías de girl groups y boy groups, con distintos estilos y ritmos.',
 Inicial:'Empieza desde cero con pasos y secuencias de K-pop a un ritmo pensado para principiantes.',
};
// día, inicio, fin, estilo, profe, inscripciones cerradas
const CLASSES:[string,string,string,string,string,boolean][]=[
 ['Lunes','17:00','18:00','Teens','Dani',false],
 ['Lunes','18:00','19:00','Kids','Dani',false],
 ['Martes','17:00','18:00','Girlgroup','Cassie',false],
 ['Martes','18:00','19:00','Girlgroup','Dani',true],
 ['Martes','19:00','20:00','Adulto','Cassie',false],
 ['Jueves','17:00','18:00','Boygroup','Joji',true],
 ['Jueves','18:00','19:00','Girlgroup Avanzado','Joji',true],
 ['Viernes','18:00','19:00','Boygroup','Anto',false],
 ['Sábado','11:00','12:00','Girlgroup','Puppy',true],
 ['Sábado','12:00','13:00','Mixto','Puppy',true],
 ['Sábado','13:00','14:00','Mixto','Shion',true],
 ['Sábado','14:00','15:00','Teens','Shion',false],
 ['Sábado','15:00','16:00','Inicial','Shion',false],
 ['Domingo','11:00','12:00','Adulto','Anto',true],
];

async function main(){
 if(await p.reservation.count()>0)throw new Error('Hay reservas registradas: no se cargan los datos iniciales para no borrarlas.');
 await p.class.deleteMany();await p.plan.deleteMany();await p.teacher.deleteMany();
 const ids=new Map<string,string>();
 for(const t of TEACHERS)ids.set(t.name,(await p.teacher.create({data:t})).id);
 await p.plan.createMany({data:[
  {name:'Clase suelta / prueba',classes:1,slots:1,priceClp:9000},
  {name:'Plan 1 vez por semana',classes:4,slots:1,priceClp:32000},
  {name:'Plan 2 veces por semana',classes:8,slots:2,priceClp:60000},
 ]});
 await p.class.createMany({data:CLASSES.map(([day,startTime,endTime,style,teacher,isClosed])=>({title:`K-pop ${style}`,description:STYLES[style],day,startTime,endTime,isClosed,capacity:8,teacherId:ids.get(teacher)!}))});
}
main().catch(e=>{console.error(e instanceof Error?e.message:e);process.exitCode=1;}).finally(()=>p.$disconnect());
