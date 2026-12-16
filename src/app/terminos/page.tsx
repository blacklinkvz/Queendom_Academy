import {currentTerms} from '@/lib/terms';
import {longDate} from '@/lib/content';
import RichText from '../rich-text';

export const dynamic='force-dynamic';
export const metadata={title:'Términos y condiciones | Queendom Academy'};

export default async function TermsPage(){
 const t=await currentTerms();
 return <main className="wrap simple-page"><article className="post">
  <a href="/" className="text-link">Volver a Queendom Academy</a>
  <h1>TÉRMINOS Y CONDICIONES</h1>
  {t?<><p className="admin-note">Actualizados el {longDate(t.createdAt)}</p><RichText text={t.content}/></>:<p className="admin-note">Los términos y condiciones se publicarán pronto.</p>}
 </article></main>;
}
