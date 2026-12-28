import Storage from 'expo-sqlite/kv-store';
/** Everything Kamo knows stays on this phone, in the app's own database. */
export const disk = {
  get: (k: string) => Storage.getItemSync(k),
  set: (k: string, v: string) => Storage.setItemSync(k, v),
};
