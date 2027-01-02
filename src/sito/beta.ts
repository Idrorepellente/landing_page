import { inInglese } from './lingua';

/** Ciò che /api/beta risponde (src/app/api/beta/route.ts). */
interface Risposta { ok?: boolean; error?: string; esito?: 'account' | 'esistente' | 'lista' | 'gia'; stato?: string | null; invitato?: boolean }
type Esito = 'nuovo' | 'invitato' | 'esistente' | 'gia' | 'lista';

const TESTI = {
  it: {
    email: 'Controlla l\'indirizzo email.', profilo: 'Scegli il tuo profilo.',
    guasto: 'La richiesta non è partita. Riprova fra poco.', troppe: '',
    esiti: {
      nuovo: ['Richiesta ricevuta', 'Abbiamo creato il tuo account. Quando la beta parte ti scriviamo noi, con le credenziali per entrare. L\'app la puoi già scaricare da questa pagina.'],
      invitato: ['Richiesta accettata', 'Ti abbiamo appena scritto: nell\'email trovi il link per scaricare l\'app e le credenziali per entrare. Se non la vedi, controlla la posta indesiderata.'],
      esistente: ['Hai già un account', 'Con questo indirizzo sei già registrato: quando la beta parte ti scriviamo noi.'],
      gia: ['Richiesta già registrata', 'Ti abbiamo già in elenco: quando la beta parte ti scriviamo noi.'],
      lista: ['Posti esauriti', 'La beta è al completo: la tua richiesta resta in lista e, se si libera un posto, ti scriviamo noi.'],
    },
  },
  en: {
    email: 'Check the email address.', profilo: 'Choose your profile.',
    guasto: 'Your request didn\'t go through. Please try again shortly.', troppe: 'Too many requests. Please try again later.',
    esiti: {
      nuovo: ['Request received', 'We\'ve created your account. When the beta starts we\'ll write to you with the credentials to sign in. You can already download the app from this page.'],
      invitato: ['Request accepted', 'We\'ve just written to you: the email has the link to download the app and the credentials to sign in. If you can\'t see it, check your spam folder.'],
      esistente: ['You already have an account', 'This address is already registered: when the beta starts we\'ll write to you.'],
      gia: ['We already have your request', 'You\'re on our list: when the beta starts we\'ll write to you.'],
      lista: ['No places left', 'The beta is full: your request stays on the list and we\'ll write to you if a place opens up.'],
    },
  },
} satisfies Record<'it' | 'en', { email: string; profilo: string; guasto: string; troppe: string; esiti: Record<Esito, [string, string]> }>;

function esitoDi(r: Risposta): Esito {
  if (r.esito === 'lista' || (r.esito === 'gia' && r.stato === 'lista')) return 'lista';
  if (r.esito === 'gia') return 'gia';
  if (r.invitato) return 'invitato';
  return r.esito === 'esistente' ? 'esistente' : 'nuovo';
}

/** La richiesta di accesso alla beta: la finestra (`<dialog data-beta>`) e il modulo che scrive su /api/beta. */
export function attivaBeta(signal: AbortSignal): void {
  const finestra = document.querySelector<HTMLDialogElement>('[data-beta]');
  const modulo = finestra?.querySelector('form');
  if (!finestra || !modulo) return;
  const trova = (che: string) => finestra.querySelector<HTMLElement>(che)!;
  const errore = trova('.beta-errore'), invia = modulo.querySelector('button')!;
  const email = modulo.elements.namedItem('email') as HTMLInputElement, profilo = modulo.elements.namedItem('profile') as HTMLSelectElement;
  const sito = modulo.elements.namedItem('sito') as HTMLInputElement;
  const testi = inInglese() ? TESTI.en : TESTI.it;

  const apri = () => { document.getElementById('menu')?.hidePopover?.(); if (!finestra.open) finestra.showModal(); };
  document.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('[data-beta-apri]')) return;
    e.preventDefault();
    apri();
  }, { signal });
  finestra.addEventListener('click', (e) => {
    const sulVelo = e.target === finestra && !(e.offsetX >= 0 && e.offsetY >= 0 && e.offsetX <= finestra.offsetWidth && e.offsetY <= finestra.offsetHeight);
    if (sulVelo || (e.target as Element).closest('[data-beta-chiudi]')) finestra.close();
  }, { signal });
  if (location.hash === '#beta') apri();

  const diErrore = (testo: string, campo?: HTMLElement) => {
    errore.textContent = testo;
    errore.hidden = false;
    campo?.setAttribute('aria-invalid', 'true');
    campo?.focus();
  };
  const mostra = (r: Risposta) => {
    const [titolo, testo] = testi.esiti[esitoDi(r)];
    trova('[data-beta-esito]').textContent = titolo;
    trova('[data-beta-testo]').textContent = testo;
    trova('[data-beta-modulo]').hidden = true;
    trova('[data-beta-fatto]').hidden = false;
    trova('[data-beta-esito]').focus();
  };

  modulo.addEventListener('submit', async (e) => {
    e.preventDefault();
    errore.hidden = true;
    for (const c of [email, profilo]) c.removeAttribute('aria-invalid');
    const indirizzo = email.value.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(indirizzo)) return diErrore(testi.email, email);
    if (!profilo.value) return diErrore(testi.profilo, profilo);
    invia.disabled = true;
    try {
      const r = await fetch('/api/beta', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: indirizzo, profile: profilo.value, sito: sito.value }) });
      const d: Risposta = await r.json().catch(() => ({}));
      if (r.ok && d.ok !== false) return mostra(d);
      // I rifiuti (dominio senza posta, troppe richieste) arrivano scritti in italiano: in inglese si ricavano dallo stato.
      if (r.status === 429) return diErrore(testi.troppe || d.error || testi.guasto);
      if (r.status === 400) return diErrore(inInglese() ? testi.email : d.error || testi.email, email);
      diErrore(testi.guasto);
    } catch {
      diErrore(testi.guasto);
    } finally {
      invia.disabled = false;
    }
  }, { signal });
}
