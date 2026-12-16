import {Notice} from '@prisma/client';
import {prisma} from '@/lib/prisma';
import {NoticeView} from '@/lib/content';
import {santiagoNow} from '@/lib/academy';
import {toDate,toIso} from '@/lib/seats';

export const noticeView=(n:Notice):NoticeView=>({id:n.id,version:n.updatedAt.getTime(),title:n.title,body:n.body,imageId:n.imageId,imageAlt:n.imageAlt,buttonText:n.buttonText,buttonUrl:n.buttonUrl,frequency:n.frequency});

// Avisos que corresponde mostrar hoy, del más nuevo al más antiguo.
export async function currentNotices(){
 const today=toDate(santiagoNow().date);
 const rows=await prisma.notice.findMany({where:{active:true,AND:[{OR:[{startsOn:null},{startsOn:{lte:today}}]},{OR:[{endsOn:null},{endsOn:{gte:today}}]}]},orderBy:{createdAt:'desc'}});
 return rows.map(noticeView);
}

export function noticeStatus(n:Notice){
 const today=santiagoNow().date;
 if(!n.active)return 'Pausado';
 if(n.endsOn&&toIso(n.endsOn)<today)return 'Terminado';
 if(n.startsOn&&toIso(n.startsOn)>today)return 'Programado';
 return 'Visible';
}
