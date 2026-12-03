// iOS/Android: the session token lives in the Keychain / Android Keystore, not in app storage.
import * as SecureStore from 'expo-secure-store';
const K = 'tarabolo.session';
export const getSecureToken = () => SecureStore.getItemAsync(K).catch(() => null);
export const setSecureToken = (t: string | null) => (t ? SecureStore.setItemAsync(K, t, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY }) : SecureStore.deleteItemAsync(K)).catch(() => {});
export const TOKEN_IN_APP_STORAGE = false;
