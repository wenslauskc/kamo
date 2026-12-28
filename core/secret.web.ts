let key = (globalThis as any).KAMO_TEST_KEY || '';
export const secret = { get: () => key as string, set: (v: string) => { key = v; } };
