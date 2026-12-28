export type Level = 'primary' | 'high' | 'diploma' | 'uni';
export type Wall = 'mist' | 'pearl' | 'lilac' | 'rose' | 'snow' | 'sky' | 'sand' | 'peach' | 'black' | 'midnight' | 'plum' | 'cocoa';
export interface Session { id: string; sub: string; start: number; end: number; kind: 'Learn' | 'Practise' | 'Review'; topic: string; ts?: string[]; done?: boolean; gone?: boolean; lock?: boolean; at?: number; w?: string }
/** A study time the student chose: when, on which days, how many subjects and which. Fewer picks than n leaves the rest to Kamo. */
export interface Slot { id: string; start: number; end: number; days?: number[]; date?: string; n: number; subs: string[] }
export interface Life { wake: number; sleep: number; best: 'early morning' | 'morning' | 'afternoon' | 'evening' | 'night'; len: number; max: number; off: number; light: Record<string, boolean>; ready: boolean; own?: boolean; times?: Slot[] }
export interface Fixed { id: string; t: string; start: number; end: number; days?: number[]; date?: string; ex?: string }
export interface Part { n: string; marks: number; note?: string; why?: string }
export interface Topic { t: string; marks: number }
export interface Exam { id: string; sub: string; name: string; date: string; start: number; dur: number; marks: number; parts: Part[]; topics: Topic[]; tips: string[]; src: string; auto?: boolean }
export interface Subject { id: string; name: string; conf: number; exam?: string; topics: string[]; color: string; n?: number; sc?: Score[]; parts?: Part[] }
export interface Score { t: string; r: number; n: number; lr: number; ln: number; at: number }
export interface Lesson { id: string; t: string; md?: string; steps?: any[]; done?: boolean; made: number }
export interface Question { q: string; options: string[]; answer: number; why: string; topic?: string }
export interface Msg { role: 'user' | 'assistant'; content: string; pic?: string; changed?: boolean }
export interface Plan { life: Life; fixed: Fixed[]; subs: Subject[]; days: Record<string, Session[]>; exams: Exam[] }
