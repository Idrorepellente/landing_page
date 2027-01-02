/**
 * I link che portano fuori dal sito. Uno vuoto non c'è ancora: il sito non lo
 * mostra (o dice «in arrivo», dove la frase ne parla). Quando c'è, si scrive
 * qui e si pubblica: compare da solo in tutte e due le lingue.
 */
export const COLLEGAMENTI = {
  github: 'https://github.com/Lyra-Capital',
  rilasci: 'https://github.com/Lyra-Capital/release/releases',
  discord: '',
  kickstarter: '',
  sponsors: '',
} as const;

export type Collegamento = keyof typeof COLLEGAMENTI;
