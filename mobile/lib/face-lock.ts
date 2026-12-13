import * as LocalAuthentication from 'expo-local-authentication';

export async function faceUnlockAvailable() {
  try {
    const [hardware, enrolled] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
    ]);
    return hardware && enrolled;
  } catch {
    return false;
  }
}

export async function promptFaceUnlock() {
  try {
    if (!(await faceUnlockAvailable())) return { ok: false as const, unavailable: true };
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock LDC Tools',
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });
    return result.success
      ? { ok: true as const, unavailable: false }
      : { ok: false as const, unavailable: false };
  } catch {
    return { ok: false as const, unavailable: true };
  }
}
