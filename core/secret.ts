import * as SecureStore from 'expo-secure-store';
/** The Claude key, encrypted with the phone's own keystore. */
export const secret = {
  get: () => SecureStore.getItem('claude-key') || '',
  set: (v: string) => (v ? SecureStore.setItem('claude-key', v) : void SecureStore.deleteItemAsync('claude-key')),
};
