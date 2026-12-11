import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const here = (file) => fileURLToPath(new URL(file, import.meta.url));

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: here('./index.html'),
        panier: here('./panier.html'),
        recette: here('./recette.html'),
      },
    },
  },
});
