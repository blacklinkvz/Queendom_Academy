// Reglas compartidas de publicaciones y avisos.
export const MAX_IMAGE_BYTES=4*1024*1024;
export const IMAGE_TYPES='image/jpeg,image/png,image/webp,image/gif';

// Solo direcciones web, rutas del sitio o secciones de la página; nunca "javascript:" ni similares.
export const isSafeUrl=(url:string)=>/^https?:\/\/[^\s]+$/i.test(url)||/^\/(?![/\\])[^\s]*$/.test(url)||/^#[\w-]+$/.test(url);
export const isExternal=(url:string)=>/^https?:/i.test(url);

export const FREQUENCIES={session:'En cada visita',daily:'Una vez al día',once:'Una sola vez'} as const;
export type Frequency=keyof typeof FREQUENCIES;
export const isFrequency=(v:string):v is Frequency=>Object.hasOwn(FREQUENCIES,v);

export type NoticeView={id:string;version:number;title:string;body:string;imageId:string|null;imageAlt:string;buttonText:string;buttonUrl:string;frequency:string};

export const slugify=(title:string)=>title.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,70).replace(/-+$/,'')||'publicacion';

export const longDate=(d:Date)=>new Intl.DateTimeFormat('es-CL',{timeZone:'America/Santiago',day:'numeric',month:'long',year:'numeric'}).format(d);
