import { defineConfig } from 'vite';

// base relativa: CrazyGames e itch.io servono il gioco da una sottocartella.
export default defineConfig({
  base: './',
  build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 2000 },
});
