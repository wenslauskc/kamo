import { create } from 'zustand';
import { disk } from './storage';
import type { Msg } from './types';
const read = (): Msg[] => { try { return JSON.parse(disk.get('kamo-chat') || '[]'); } catch { return []; } };
/** The conversation stays on the phone; only the last few messages go to Claude. */
export const useChat = create<{ list: Msg[]; hints: boolean }>(() => ({ list: read(), hints: false }));
export const setChat = (list: Msg[]) => { useChat.setState({ list }); disk.set('kamo-chat', JSON.stringify(list.slice(-60))); };
