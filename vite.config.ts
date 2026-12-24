import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { appConfig } from './app.config.ts';

export default defineConfig({
  root: 'src/shell',
  publicDir: resolve(import.meta.dirname, 'public'),
  define: {
    __APP_CONFIG__: JSON.stringify({
      appName: appConfig.appName,
      panelUrl: appConfig.panelUrl,
      allowedHosts: appConfig.allowedHosts,
      backgroundColor: appConfig.backgroundColor,
      accentColor: appConfig.accentColor,
    }),
  },
  build: {
    outDir: resolve(import.meta.dirname, 'dist'),
    emptyOutDir: true,
    rolldownOptions: {
      input: {
        index: resolve(import.meta.dirname, 'src/shell/index.html'),
        offline: resolve(import.meta.dirname, 'src/shell/offline.html'),
      },
    },
  },
});
