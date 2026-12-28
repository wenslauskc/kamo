// Only for previewing the screens in a browser while developing.
export const disk = {
  get: (k: string) => localStorage.getItem(k),
  set: (k: string, v: string) => localStorage.setItem(k, v),
};
