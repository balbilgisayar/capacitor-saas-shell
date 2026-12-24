import type { CapacitorConfig } from '@capacitor/cli';
import { appConfig } from './app.config.ts';

const config: CapacitorConfig = {
  appId: appConfig.appId,
  appName: appConfig.appName,
  webDir: 'dist',
  backgroundColor: appConfig.backgroundColor,
  server: {
    // Only the panel host gets the native bridge. Other ALLOWED_HOSTS may load, without native access.
    allowNavigation: appConfig.allowedHosts.slice(0, 1),
    errorPath: 'offline.html',
  },
  plugins: {
    ShellNavigation: {
      panelUrl: appConfig.panelUrl,
      allowedHosts: appConfig.allowedHosts,
      deepLinkScheme: appConfig.deepLinkScheme,
    },
    SystemBars: {
      // Capacitor names the style after the background: LIGHT means dark content.
      style: appConfig.statusBarContent === 'dark' ? 'LIGHT' : 'DARK',
    },
  },
};

export default config;
