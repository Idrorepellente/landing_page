'use client';

import { useEffect } from 'react';
import { avvia } from '@/sito/avvia';

/** Fa partire gli script della pagina (src/sito) quando è pronta. Non disegna niente. */
export default function Comportamenti() {
  useEffect(() => avvia(), []);
  return null;
}
