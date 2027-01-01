import { MISURAZIONE } from '@/lib/misurazione';

/* Consent Mode v2: tutto negato finché iubenda non comunica una scelta. */
const CONSENSO = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:2000});`;

const tagManager = (id: string): string =>
  `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${id}');`;

/**
 * Banner dei cookie e Tag Manager, in testa a ogni pagina. L'ordine conta:
 * consenso negato, poi iubenda, poi Google. Per questo lo script di iubenda
 * non è async.
 */
export default function Misurazione() {
  const { iubenda, tagManager: gtm } = MISURAZIONE;
  if (!iubenda) return null;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: CONSENSO }} />
      {/* eslint-disable-next-line @next/next/no-sync-scripts */}
      <script src={`https://embeds.iubenda.com/widgets/${iubenda}.js`} />
      {gtm && <script dangerouslySetInnerHTML={{ __html: tagManager(gtm) }} />}
    </>
  );
}
