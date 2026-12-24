import { describe, expect, it, vi } from 'vitest';
import { setupPushNotifications, type PushPlugin } from '../src/modules/pushNotifications.ts';

function fakePush(receive: string) {
  const listeners = new Map<string, (value: never) => void>();
  const register = vi.fn(() => Promise.resolve());
  const plugin: PushPlugin = {
    requestPermissions: () => Promise.resolve({ receive }),
    register,
    addListener: (event: string, listener: (value: never) => void) => {
      listeners.set(event, listener);
      return Promise.resolve();
    },
  };
  const emit = (event: string, value: unknown) => listeners.get(event)?.(value as never);
  return { plugin, register, emit };
}

const options = () => ({ allowedHosts: ['app.example.com'], onToken: vi.fn(), open: vi.fn() });

describe('setupPushNotifications', () => {
  it('does not register without permission', async () => {
    const push = fakePush('denied');
    await expect(setupPushNotifications(push.plugin, options())).resolves.toBe(false);
    expect(push.register).not.toHaveBeenCalled();
  });

  it('forwards the token and opens only allowed URLs', async () => {
    const push = fakePush('granted');
    const handlers = options();
    await expect(setupPushNotifications(push.plugin, handlers)).resolves.toBe(true);
    push.emit('registration', { value: 'token' });
    for (const url of ['https://evil.test/', 'https://app.example.com/a']) {
      push.emit('pushNotificationActionPerformed', { notification: { data: { url } } });
    }
    expect(handlers.onToken).toHaveBeenCalledWith('token');
    expect(handlers.open.mock.calls).toEqual([['https://app.example.com/a']]);
  });
});
