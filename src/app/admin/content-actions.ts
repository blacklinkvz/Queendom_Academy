'use server';
import {redirect} from 'next/navigation';
import {revalidatePath} from 'next/cache';
import {Prisma} from '@prisma/client';
import {prisma} from '@/lib/prisma';
import {requireAdmin} from '@/lib/admin-auth';
import {ManageError,Result,attempt} from '@/lib/manage';
import {MAX_IMAGE_BYTES,isFrequency,isSafeUrl,slugify} from '@/lib/content';
import {toDate,toIso} from '@/lib/seats';

const refresh=()=>revalidatePath('/admin','layout');
const text=(form:FormData,name:string)=>String(form.get(name)??'').trim();

// El tipo se deduce del contenido: el nombre y el tipo que envía el navegador no son confiables.
function imageType(b:Uint8Array){
 const ascii=(from:number,to:number)=>String.fromCharCode(...b.slice(from,to));
 if(b[0]===0xff&&b[1]===0xd8&&b[2]===0xff)return 'image/jpeg';
 if(b[0]===0x89&&ascii(1,4)==='PNG')return 'image/png';
 if(ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP')return 'image/webp';
 if(ascii(0,4)==='GIF8')return 'image/gif';
 return null;
}
async function readImage(form:FormData){
 const file=form.get('image');
 if(!(file instanceof File)||!file.size)return null;
 if(file.size>MAX_IMAGE_BYTES)throw new ManageError('La imagen puede pesar hasta 4 MB.');
 const data=new Uint8Array(await file.arrayBuffer());
 const mime=imageType(data);
 if(!mime)throw new ManageError('La imagen debe ser JPG, PNG, WebP o GIF.');
 return {data,mime};
}
// Devuelve el id de imagen que debe quedar y elimina la anterior si se reemplaza o se quita.
async function applyImage(tx:Prisma.TransactionClient,form:FormData,image:Awaited<ReturnType<typeof readImage>>,old:string|null){
 const remove=form.get('removeImage')==='on';
 if(old&&(image||remove))await tx.image.deleteMany({where:{id:old}});
 if(image)return (await tx.image.create({data:image,select:{id:true}})).id;
 return remove?null:old;
}

export async function savePost(id:string|null,form:FormData):Promise<Result>{
 await requireAdmin();
 const title=text(form,'title').replace(/\s+/g,' ');
 const summary=text(form,'summary').replace(/\s+/g,' ');
 const content=text(form,'content');
 const imageAlt=text(form,'imageAlt');
 const published=form.get('published')==='on';
 if(!title||title.length>120)return {error:'Escribe un título de hasta 120 caracteres.'};
 if(summary.length>240)return {error:'El resumen puede tener hasta 240 caracteres.'};
 if(!content||content.length>20000)return {error:'Escribe el contenido (hasta 20.000 caracteres).'};
 if(imageAlt.length>200)return {error:'La descripción de la imagen puede tener hasta 200 caracteres.'};
 const saved=await attempt(async()=>{
  const image=await readImage(form);
  return prisma.$transaction(async tx=>{
   const old=id===null?null:await tx.post.findUnique({where:{id:String(id)}});
   if(id!==null&&!old)throw new ManageError('La publicación ya no existe.');
   const imageId=await applyImage(tx,form,image,old?.imageId??null);
   const data={title,summary,content,imageAlt,imageId,published,publishedAt:old?.publishedAt??(published?new Date():null)};
   // La dirección no cambia al editar, para no romper enlaces compartidos.
   if(old)return (await tx.post.update({where:{id:old.id},data})).id;
   const base=slugify(title);
   const used=new Set((await tx.post.findMany({where:{slug:{startsWith:base}},select:{slug:true}})).map(p=>p.slug));
   let slug=base;
   for(let n=2;used.has(slug);n++)slug=`${base}-${n}`;
   return (await tx.post.create({data:{...data,slug}})).id;
  });
 });
 if('error' in saved)return saved;
 refresh();
 if(id===null)redirect(`/admin/publicaciones/${saved.value}`);
 return {ok:published?'Guardada y publicada.':'Guardada como borrador.'};
}

export async function deletePost(id:string):Promise<Result>{
 await requireAdmin();
 const done=await attempt(()=>prisma.$transaction(async tx=>{
  const old=await tx.post.findUnique({where:{id:String(id)}});
  if(!old)return;
  await tx.post.delete({where:{id:old.id}});
  if(old.imageId)await tx.image.deleteMany({where:{id:old.imageId}});
 }));
 if('error' in done)return done;
 refresh();
 redirect('/admin#publicaciones');
}

export async function saveNotice(id:string|null,form:FormData):Promise<Result>{
 await requireAdmin();
 const title=text(form,'title').replace(/\s+/g,' ');
 const body=text(form,'body');
 const imageAlt=text(form,'imageAlt');
 const buttonText=text(form,'buttonText');
 const buttonUrl=text(form,'buttonUrl');
 const frequency=text(form,'frequency');
 const starts=text(form,'startsOn');
 const ends=text(form,'endsOn');
 const valid=(iso:string)=>!iso||(/^\d{4}-\d{2}-\d{2}$/.test(iso)&&!Number.isNaN(toDate(iso).getTime())&&toIso(toDate(iso))===iso);
 if(!title||title.length>80)return {error:'Escribe un título de hasta 80 caracteres.'};
 if(body.length>1500)return {error:'El mensaje puede tener hasta 1.500 caracteres.'};
 if(imageAlt.length>200)return {error:'La descripción de la imagen puede tener hasta 200 caracteres.'};
 if(!!buttonText!==!!buttonUrl)return {error:'Para mostrar un botón, completa su texto y su enlace.'};
 if(buttonText.length>40)return {error:'El texto del botón puede tener hasta 40 caracteres.'};
 if(buttonUrl&&(buttonUrl.length>500||!isSafeUrl(buttonUrl)))return {error:'El enlace debe empezar con https://, / o # (por ejemplo, #planes).'};
 if(!isFrequency(frequency))return {error:'Elige cada cuánto se muestra.'};
 if(!valid(starts)||!valid(ends))return {error:'Elige fechas válidas.'};
 if(starts&&ends&&ends<starts)return {error:'La fecha de término debe ser igual o posterior a la de inicio.'};
 const saved=await attempt(async()=>{
  const image=await readImage(form);
  return prisma.$transaction(async tx=>{
   const old=id===null?null:await tx.notice.findUnique({where:{id:String(id)}});
   if(id!==null&&!old)throw new ManageError('El aviso ya no existe.');
   const imageId=await applyImage(tx,form,image,old?.imageId??null);
   if(!body&&!imageId)throw new ManageError('Agrega un mensaje o una imagen.');
   const data={title,body,imageAlt,imageId,buttonText,buttonUrl,frequency,active:form.get('active')==='on',startsOn:starts?toDate(starts):null,endsOn:ends?toDate(ends):null};
   return (old?await tx.notice.update({where:{id:old.id},data}):await tx.notice.create({data})).id;
  });
 });
 if('error' in saved)return saved;
 refresh();
 if(id===null)redirect(`/admin/avisos/${saved.value}`);
 return {ok:'Cambios guardados.'};
}

export async function setNoticeActive(id:string,active:boolean){
 await requireAdmin();
 await prisma.notice.updateMany({where:{id:String(id)},data:{active:active===true}});
 refresh();
}

export async function deleteNotice(id:string):Promise<Result>{
 await requireAdmin();
 const done=await attempt(()=>prisma.$transaction(async tx=>{
  const old=await tx.notice.findUnique({where:{id:String(id)}});
  if(!old)return;
  await tx.notice.delete({where:{id:old.id}});
  if(old.imageId)await tx.image.deleteMany({where:{id:old.imageId}});
 }));
 if('error' in done)return done;
 refresh();
 redirect('/admin#avisos');
}
