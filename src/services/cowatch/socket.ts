import { io } from 'socket.io-client';
import { config } from '../../config/env';

export const cowatchSocket = io(config.cowatchUrl, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
});

// Render's free tier can need ~40 s to wake up, so be patient before giving up.
export const COWATCH_ACK_TIMEOUT_MS = 45_000;

/** Fire-and-forget request that wakes the server while the user is still typing a name. */
export function wakeCowatchServer(): void {
  try {
    const base = config.cowatchUrl.replace(/\/+$/, '');
    fetch(`${base}/health`, { method: 'GET' }).catch(() => {});
  } catch {
    /* ignore */
  }
}

export function emitCowatchWithAck<T>(event: string, payload: object): Promise<T> {
  cowatchSocket.connect();
  return new Promise<T>((resolve, reject) => {
    let settled = false;
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      cowatchSocket.off('connect_error', onConnectError);
      callback();
    };
    const onConnectError = (error: Error) => finish(() => reject(error));
    cowatchSocket.once('connect_error', onConnectError);
    cowatchSocket
      .timeout(COWATCH_ACK_TIMEOUT_MS)
      .emit(event, payload, (timeoutError: Error | null, result: T) => {
        if (timeoutError) {
          return finish(() =>
            reject(new Error('The watch-together server is waking up. Give it a few seconds and try again.')),
          );
        }
        finish(() => resolve(result));
      });
  });
}
