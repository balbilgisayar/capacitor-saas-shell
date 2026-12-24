import { registerPlugin } from '@capacitor/core';

export interface ShellNavigationPlugin {
  /** The panel URL, or the deep link that launched the app. */
  getStartUrl(): Promise<{ url: string }>;
}

export const ShellNavigation = registerPlugin<ShellNavigationPlugin>('ShellNavigation', {
  // Browser preview (`npm run dev`).
  web: { getStartUrl: () => Promise.resolve({ url: __APP_CONFIG__.panelUrl }) },
});
