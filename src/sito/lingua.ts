/** La lingua della pagina, scritta dal server sul contenitore del sito. */
export const inInglese = (): boolean => document.querySelector('[data-sito]')?.getAttribute('lang') === 'en';
