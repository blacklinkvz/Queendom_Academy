import {Barlow_Condensed,DM_Sans} from 'next/font/google';
import './globals.css';

const heading=Barlow_Condensed({subsets:['latin'],weight:['700','800','900'],variable:'--font-heading'});
const body=DM_Sans({subsets:['latin'],variable:'--font-body'});

export const metadata={title:'Queendom Academy | Clases de K-pop en Concepción',description:'Aprende tus coreografías favoritas de K-pop. Clases para niños, adolescentes y adultos en el centro de Concepción.'};
export default function RootLayout({children}:{children:React.ReactNode}){
 return <html lang="es" className={`${heading.variable} ${body.variable}`}><body>{children}</body></html>;
}
