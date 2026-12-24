import { describe, expect, it, vi } from 'vitest';
import { watchNetwork, type NetworkSource } from '../src/shell/reconnect.ts';

function fakeNetwork(initial: boolean) {
  let emit: (status: { connected: boolean }) => void = () => undefined;
  const source: NetworkSource = {
    getStatus: () => Promise.resolve({ connected: initial }),
    addListener: (_event, listener) => {
      emit = listener;
      return Promise.resolve();
    },
  };
  return { source, set: (connected: boolean) => { emit({ connected }); } };
}

describe('watchNetwork', () => {
  it('reconnects only after being offline', async () => {
    const network = fakeNetwork(false);
    const handlers = { onOnline: vi.fn(), onOffline: vi.fn() };
    await expect(watchNetwork(network.source, handlers)).resolves.toBe(false);
    expect(handlers.onOffline).toHaveBeenCalledTimes(1);
    network.set(true);
    network.set(true);
    expect(handlers.onOnline).toHaveBeenCalledTimes(1);
  });

  it('does not reload while already online', async () => {
    const network = fakeNetwork(true);
    const handlers = { onOnline: vi.fn(), onOffline: vi.fn() };
    await watchNetwork(network.source, handlers);
    network.set(true);
    expect(handlers.onOnline).not.toHaveBeenCalled();
    network.set(false);
    network.set(true);
    expect(handlers.onOffline).toHaveBeenCalledTimes(1);
    expect(handlers.onOnline).toHaveBeenCalledTimes(1);
  });
});
