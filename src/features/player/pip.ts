import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

type PipNative = { isSupported: () => boolean; setAutoEnter: (enabled: boolean) => boolean };

const native: PipNative | null =
  Platform.OS === 'android' ? (requireOptionalNativeModule('LtPip') as PipNative | null) : null;

/** True on Android 12+ phones with picture-in-picture, in a build that includes the native piece. */
export function pipSupported(): boolean {
  try {
    return !!native?.isSupported();
  } catch {
    return false;
  }
}

/** While on, leaving the app (home button / gesture) shrinks the video into a floating window. */
export function setPipAutoEnter(enabled: boolean): void {
  try {
    native?.setAutoEnter(enabled);
  } catch {
    // PiP is a bonus; never break playback.
  }
}
