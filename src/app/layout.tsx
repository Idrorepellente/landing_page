import type { Metadata } from 'next';
import localFont from 'next/font/local';
import Misurazione from '@/components/Misurazione';
import '@/stile/fondamenta.css';

// I due caratteri stanno nel sito: nessuna richiesta a Google Fonts, e niente salti quando arrivano.
const geist = localFont({ src: '../caratteri/geist.woff2', weight: '100 900', variable: '--carattere', display: 'swap', adjustFontFallback: 'Arial' });
const geistMono = localFont({ src: '../caratteri/geist-mono.woff2', weight: '100 900', variable: '--carattere-codice', display: 'swap', preload: false, adjustFontFallback: false });

export const metadata: Metadata = {
  metadataBase: new URL('https://www.lyra-capital.it'),
  // Icone: vengono dai file in src/app (favicon.ico, icon.svg, icon1.png 192x192, apple-icon.png).
  // Next le dichiara da solo nel <head> e, quando ci sono i file, ignora un eventuale campo `icons` qui.
  // Il PNG a 192 px (multiplo di 48) e' quello che Google preferisce per l'icona nei risultati di ricerca.
  title: 'Lyra Capital — il desk quant che gira sul tuo computer',
  description: 'Costruisci strategie con codice Python, blocchi o un copilota AI locale, validale fuori campione con walk-forward e Monte Carlo e portale verso il live. Gratis, con i tuoi dati.',
  keywords: ['trading quantitativo', 'trading algoritmico', 'backtest', 'walk-forward', 'strategie di trading', 'no-code trading', 'ensemble', 'quant', 'automazione trading', 'validazione strategie', 'Lyra'],
  applicationName: 'Lyra Capital',
  authors: [{ name: 'Lyra Capital' }],
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    locale: 'it_IT',
    siteName: 'Lyra Capital',
    url: 'https://www.lyra-capital.it',
    title: 'Lyra Capital — il desk quant che gira sul tuo computer',
    description: 'Codice, blocchi o copilota AI locale; walk-forward, Monte Carlo e portafoglio; verso il live. Gratis, con i tuoi dati.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Lyra Capital — il desk quant che gira sul tuo computer',
    description: 'Codice, blocchi o copilota AI locale; walk-forward, Monte Carlo e portafoglio; verso il live. Gratis, con i tuoi dati.',
  },
};

// Il tema si sceglie prima di disegnare, così lo sfondo è quello giusto dal primo istante:
// la scelta fatta con il pulsante («lyra-tema») o, senza, quella del sistema.
const TEMA = '(function(){var t=null;try{t=localStorage.getItem("lyra-tema")}catch(e){}if(t!=="chiaro"&&t!=="scuro"){t=window.matchMedia&&matchMedia("(prefers-color-scheme: light)").matches?"chiaro":"scuro"}document.documentElement.setAttribute("data-tema",t)})();';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it" className={`${geist.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: TEMA }} />
        <Misurazione />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
