// Respuesta de las acciones del panel.
export type Result={error?:string;ok?:string};

// Errores cuyo mensaje se puede mostrar en el panel.
export class ManageError extends Error{}

export async function attempt<T>(work:()=>Promise<T>):Promise<{value:T}|{error:string}>{
 try{return {value:await work()};}catch(e){
  if(e instanceof ManageError)return {error:e.message};
  console.error('Error en el panel',e);
  return {error:'No se pudo guardar. Inténtalo nuevamente.'};
 }
}
