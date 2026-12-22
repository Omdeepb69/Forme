import type { Answer } from './types';
import { hash } from './forme';

const POOL: Record<string, string[]> = {
  happened: ['What happened today?', 'Walk through the day. Where does it start?', 'If someone had followed you today, what would they have seen?', 'What will you have forgotten about today by next month?'],
  well: ['What went right, even slightly?', 'What are you quietly pleased about?', 'Which moment would you keep?', 'What did you do that yesterday\'s you would thank you for?'],
  wrong: ['What went wrong?', 'Where did the day get away from you?', 'What did you avoid, and what were you avoiding in it?', 'Which hour would you take back?'],
  learned: ['What do you know tonight that you didn\'t this morning?', 'What would you tell yourself at 7 am?', 'What does today suggest about tomorrow?', 'What did today teach you about how you work?'],
};
export const KINDS = Object.keys(POOL);
export const promptsFor = (key: string): Answer[] => KINDS.map((id) => ({ id, q: POOL[id][hash(key + id) % POOL[id].length], text: '' }));
