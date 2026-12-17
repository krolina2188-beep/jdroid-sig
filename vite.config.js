import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' permite desplegar en cualquier subruta de GitHub Pages sin errores de rutas
export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
});
