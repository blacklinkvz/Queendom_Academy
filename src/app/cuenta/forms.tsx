'use client';
import {MAX_USER_PASSWORD,MIN_USER_PASSWORD} from '@/lib/account';
import {Result} from '@/lib/manage';
import {Message,useAction} from '../action-form';
import {register,resetPassword,saveAccount,signIn} from './actions';

type Profile={firstName:string;lastName:string;email:string;phone:string};
const NEW={type:'password',autoComplete:'new-password',minLength:MIN_USER_PASSWORD,maxLength:MAX_USER_PASSWORD} as const;

// method="post" evita que la clave quede en la dirección si se envía antes de que cargue la página.
function Form({action,submit,children}:{action:(f:FormData)=>Promise<Result>;submit:string;children:React.ReactNode}){
 const {pending,result,run}=useAction();
 return <form method="post" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);run(()=>action(f));}}>
  {children}
  <Message result={result}/>
  <button className="button" disabled={pending}>{pending?'Un momento…':submit}</button>
 </form>;
}
function ProfileFields({user}:{user?:Profile}){
 return <>
  <div className="form-pair even">
   <label>Nombre<input name="firstName" autoComplete="given-name" required maxLength={60} defaultValue={user?.firstName}/></label>
   <label>Apellido<input name="lastName" autoComplete="family-name" required maxLength={60} defaultValue={user?.lastName}/></label>
  </div>
  <div className="form-pair even">
   <label>Correo<input name="email" type="email" autoComplete="email" required maxLength={160} defaultValue={user?.email}/></label>
   <label>Teléfono<input name="phone" type="tel" autoComplete="tel" placeholder="+56 9…" required maxLength={22} defaultValue={user?.phone}/></label>
  </div>
 </>;
}

export function RegisterForm({next}:{next:string}){
 return <Form action={f=>register(next,f)} submit="Crear cuenta">
  <ProfileFields/>
  <label>RUT<input name="rut" placeholder="12.345.678-5" required maxLength={14} autoComplete="off"/></label>
  <div className="form-pair even">
   <label>Clave<input name="password" required {...NEW}/><small>Mínimo {MIN_USER_PASSWORD} caracteres.</small></label>
   <label>Repite la clave<input name="repeat" required {...NEW}/></label>
  </div>
 </Form>;
}
export function SignInForm({next}:{next:string}){
 return <Form action={f=>signIn(next,f)} submit="Ingresar">
  <label>Correo<input name="email" type="email" autoComplete="username" required maxLength={160}/></label>
  <label>Clave<input name="password" type="password" autoComplete="current-password" required maxLength={MAX_USER_PASSWORD}/></label>
 </Form>;
}
export function AccountForm({user}:{user:Profile}){
 return <Form action={saveAccount} submit="Guardar cambios">
  <ProfileFields user={user}/>
  <label>Clave nueva (opcional)<input name="newPassword" {...NEW}/><small>Déjala en blanco para mantener la actual.</small></label>
  <label>Clave actual<input name="password" type="password" autoComplete="current-password" required maxLength={MAX_USER_PASSWORD}/><small>La pedimos para confirmar los cambios.</small></label>
 </Form>;
}
export function ResetForm({token}:{token:string}){
 return <Form action={f=>resetPassword(token,f)} submit="Guardar clave e ingresar">
  <label>Clave nueva<input name="password" required {...NEW}/><small>Mínimo {MIN_USER_PASSWORD} caracteres.</small></label>
  <label>Repite la clave<input name="repeat" required {...NEW}/></label>
 </Form>;
}
