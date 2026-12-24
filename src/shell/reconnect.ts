export interface NetworkSource {
  getStatus(): Promise<{ connected: boolean }>;
  addListener(event: 'networkStatusChange', listener: (status: { connected: boolean }) => void): Promise<unknown>;
}

export interface ReconnectHandlers {
  onOnline(): void;
  onOffline(): void;
}

/**
 * Reports the current status, then every change. `onOnline` fires only after an
 * offline-to-online transition, so a failing server cannot cause a reload loop.
 */
export async function watchNetwork(network: NetworkSource, handlers: ReconnectHandlers): Promise<boolean> {
  let connected: boolean | undefined;
  const update = (next: boolean): void => {
    if (next === connected) return;
    const reconnected = connected === false && next;
    connected = next;
    if (reconnected) handlers.onOnline();
    else if (!next) handlers.onOffline();
  };
  await network.addListener('networkStatusChange', (status) => {
    update(status.connected);
  });
  const status = await network.getStatus();
  // A change event that arrived first is newer than this snapshot.
  connected ??= status.connected;
  if (!connected) handlers.onOffline();
  return connected;
}
