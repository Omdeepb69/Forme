/** Stands in for the app's sound and native modules, so the inking demo doesn't bring the journal's storage along. */
const tap = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not every browser has it */ } };
export const buzz = { light: () => tap(6), medium: () => tap(14), heavy: () => tap(26), done: () => tap(26) };
export const roll = (_speed: number) => {};
export const thunk = () => {};
