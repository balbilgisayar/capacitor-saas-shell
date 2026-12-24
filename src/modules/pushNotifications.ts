/**
 * OPTIONAL module, not bundled by default. See docs/push-notifications.md.
 * Runs inside your web panel (where the user is signed in), not in the shell.
 */
import { classifyUrl } from '../lib/urlPolicy.ts';

/** The subset of @capacitor/push-notifications used here. */
export interface PushPlugin {
  requestPermissions(): Promise<{ receive: string }>;
  register(): Promise<void>;
  addListener(event: 'registration', listener: (token: { value: string }) => void): Promise<unknown>;
  addListener(event: 'registrationError', listener: (error: unknown) => void): Promise<unknown>;
  addListener(
    event: 'pushNotificationActionPerformed',
    listener: (action: { notification: { data?: { url?: unknown } } }) => void,
  ): Promise<unknown>;
}

export interface PushOptions {
  allowedHosts: readonly string[];
  /** Send the device token to your backend. */
  onToken(token: string): void;
  /** Navigate to the URL from a tapped notification. */
  open(url: string): void;
  onError?(error: unknown): void;
}

export async function setupPushNotifications(push: PushPlugin, options: PushOptions): Promise<boolean> {
  await push.addListener('registration', (token) => {
    options.onToken(token.value);
  });
  await push.addListener('registrationError', (error) => {
    options.onError?.(error);
  });
  await push.addListener('pushNotificationActionPerformed', ({ notification }) => {
    const url = notification.data?.url;
    if (typeof url === 'string' && classifyUrl(url, options.allowedHosts) === 'internal') options.open(url);
  });

  const permission = await push.requestPermissions();
  if (permission.receive !== 'granted') return false;
  await push.register();
  return true;
}
