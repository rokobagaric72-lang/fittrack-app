import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Encrypted key-value storage (iOS Keychain / Android Keystore).
 * Values are split into chunks because SecureStore entries should stay below ~2 KB.
 *
 * Web fallback: localStorage (NOT encrypted). The web build is a development preview only –
 * see docs/SECURITY.md.
 */
const CHUNK_SIZE = 1800;
const OPTIONS: SecureStore.SecureStoreOptions = {
  // Not included in iCloud/iTunes backups, only readable while the device is unlocked.
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};
const isWeb = Platform.OS === 'web';

const safeKey = (key: string) => key.replace(/[^A-Za-z0-9._-]/g, '_');

async function readCount(key: string): Promise<number> {
  const raw = await SecureStore.getItemAsync(`${safeKey(key)}.n`, OPTIONS);
  const count = raw ? Number.parseInt(raw, 10) : 0;
  return Number.isFinite(count) ? count : 0;
}

export const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    if (isWeb) return globalThis.localStorage?.getItem(key) ?? null;
    const count = await readCount(key);
    if (count === 0) return null;
    const parts = await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(`${safeKey(key)}.${i}`, OPTIONS)));
    if (parts.some((p) => p === null)) return null;
    return parts.join('');
  },

  async setItem(key: string, value: string): Promise<void> {
    if (isWeb) {
      globalThis.localStorage?.setItem(key, value);
      return;
    }
    const previous = await readCount(key);
    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += CHUNK_SIZE) chunks.push(value.slice(i, i + CHUNK_SIZE));
    await Promise.all(chunks.map((chunk, i) => SecureStore.setItemAsync(`${safeKey(key)}.${i}`, chunk, OPTIONS)));
    await SecureStore.setItemAsync(`${safeKey(key)}.n`, String(chunks.length), OPTIONS);
    for (let i = chunks.length; i < previous; i++) await SecureStore.deleteItemAsync(`${safeKey(key)}.${i}`, OPTIONS);
  },

  async removeItem(key: string): Promise<void> {
    if (isWeb) {
      globalThis.localStorage?.removeItem(key);
      return;
    }
    const count = await readCount(key);
    for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(`${safeKey(key)}.${i}`, OPTIONS);
    await SecureStore.deleteItemAsync(`${safeKey(key)}.n`, OPTIONS);
  },
};
