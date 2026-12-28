import { create } from 'zustand';
/** One sheet at a time, opened from anywhere. */
export type SheetName = 'add' | 'event' | 'subject' | 'exam' | 'session' | 'feel' | 'key' | 'name' | 'report' | 'time';
export const useSheet = create<{ name: SheetName | null; arg: any; n: number }>(() => ({ name: null, arg: null, n: 0 }));
export const openSheet = (name: SheetName, arg: any = {}) => useSheet.setState((s) => ({ name, arg, n: s.n + 1 }));
export const closeSheet = () => useSheet.setState({ name: null });
