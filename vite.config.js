import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' keeps the build working from any folder or GitHub Pages sub-path.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5173 },
  build: { target: 'es2019', chunkSizeWarningLimit: 1500 },
});
