import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';

export default defineConfig([
  ...nextVitals,
  {
    rules: {
      '@next/next/no-img-element': 'off',
      'react/no-unescaped-entities': 'off',
      // «Back to the site» ricarica la home intera, di proposito: i suoi
      // comportamenti (src/lib/behaviors.js) si montano al caricamento.
      '@next/next/no-html-link-for-pages': 'off',
      // Regola del compilatore di React, che qui non si usa.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  globalIgnores(['.next/**', 'build/**', 'public/**', 'next-env.d.ts']),
]);
