import { Network } from '@capacitor/network';
import { classifyUrl } from '../lib/urlPolicy.ts';
import { ShellNavigation } from './plugin.ts';
import { watchNetwork } from './reconnect.ts';
import './styles.css';

function element(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing #${id}`);
  return found;
}

async function openPanel(): Promise<void> {
  element('spinner').hidden = false;
  element('offline').hidden = true;
  let url = __APP_CONFIG__.panelUrl;
  try {
    const start = await ShellNavigation.getStartUrl();
    if (classifyUrl(start.url, __APP_CONFIG__.allowedHosts) === 'internal') url = start.url;
  } catch (error) {
    console.warn('getStartUrl failed, using PANEL_URL', error);
  }
  // replace(): the shell page must not stay in back-button history.
  window.location.replace(url);
}

function showOffline(connected: boolean): void {
  element('spinner').hidden = true;
  element('offline').hidden = false;
  element('title').textContent = connected ? "Can't reach the server" : "You're offline";
  element('message').textContent = connected
    ? `${__APP_CONFIG__.appName} didn't respond. Please try again in a moment.`
    : "Check your connection. We'll reconnect automatically.";
}

export async function startShell({ autoOpen }: { autoOpen: boolean }): Promise<void> {
  const root = document.documentElement.style;
  root.setProperty('--background', __APP_CONFIG__.backgroundColor);
  root.setProperty('--accent', __APP_CONFIG__.accentColor);
  element('retry').addEventListener('click', () => void openPanel());

  let connected = true;
  try {
    connected = await watchNetwork(Network, {
      onOnline: () => void openPanel(),
      onOffline: () => {
        showOffline(false);
      },
    });
  } catch (error) {
    console.warn('Network status unavailable', error);
  }

  if (!connected) return;
  if (autoOpen) await openPanel();
  else showOffline(true);
}
