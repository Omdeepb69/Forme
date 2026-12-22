import { COUNTER } from './config';

export interface Visit { mine: number | null; total: number }
const MARK = 'forme-visitor';

function recall() {
  try { return Number(localStorage.getItem(MARK)) || null; } catch { return null; }
}

/** Gives each browser one number, the first time it comes. Returns null when the counter can't be reached. */
export async function visit(): Promise<Visit | null> {
  const mine = recall(), counts = !mine && location.host === COUNTER.host;
  try {
    const r = await fetch(`https://abacus.jasoncameron.dev/${counts ? 'hit' : 'get'}/${COUNTER.space}/${COUNTER.key}`, { signal: AbortSignal.timeout(6000), referrerPolicy: 'no-referrer' });
    if (!r.ok) return null;
    const total = Number((await r.json()).value);
    if (!(total > 0)) return null;
    if (!counts) return { mine, total };
    try { localStorage.setItem(MARK, String(total)); } catch { /* private browsing: counted again next time */ }
    return { mine: total, total };
  } catch { return null; }
}
