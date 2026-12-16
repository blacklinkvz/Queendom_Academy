'use client';
import {useState,useTransition} from 'react';
import {Result} from '@/lib/manage';

// Envía sin vaciar el formulario, para no perder lo escrito si hay un error.
export function useAction(){
 const [pending,start]=useTransition();
 const [result,setResult]=useState<Result>({});
 const run=(action:()=>Promise<Result>)=>{setResult({});start(async()=>{
  try{setResult((await action())??{});}
  catch(e){
   // Las redirecciones de Next.js viajan como error y deben seguir su curso.
   if(typeof (e as {digest?:unknown})?.digest==='string'&&String((e as {digest:string}).digest).startsWith('NEXT_'))throw e;
   setResult({error:'No se pudo conectar con el servidor. Inténtalo nuevamente.'});
  }
 });};
 return {pending,result,run};
}
export function Message({result}:{result:Result}){
 if(result.error)return <p className="error" role="alert">{result.error}</p>;
 return result.ok?<p className="success" role="status">{result.ok}</p>:null;
}
