export type LineState = 'standing' | 'inked' | 'partial' | 'left' | 'released';

export interface Line {
  id: string;
  text: string;
  time: string;
  cue: string;
  obstacle: string;
  plan: string;
  least: string;
  goalId: string | null;
  state: LineState;
  doneAt: number | null;
  beganAt: number | null;
  worked: number;
  reason: string;
  carry: boolean;
  moved: number;
  seeded: boolean;
}

export interface Note { id: string; at: number; text: string; photo: string | null }
export interface Answer { id: string; q: string; text: string }
export interface Mood { x: number; y: number }

export interface Day {
  key: string;
  setAt: number | null;
  lines: Line[];
  notes: Note[];
  answers: Answer[];
  headline: string;
  mood: Mood | null;
  tomorrow: string;
  printedAt: number | null;
  no: number;
  margins: Note[];
  step: string;
}

export interface Goal {
  id: string;
  title: string;
  why: string;
  by: string;
  target: number;
  createdAt: number;
  finishedAt: number | null;
  letter: string;
  letterOpenedAt: number | null;
}

export interface Week { key: string; answer: string; change: string }

export interface Settings {
  name: string;
  signature: number[][];
  wake: string;
  evening: string;
  sound: boolean;
  haptics: boolean;
  notify: boolean;
  witness: string;
  onboardedAt: number | null;
}

export interface DB {
  version: 1;
  settings: Settings;
  days: Record<string, Day>;
  goals: Goal[];
  weeks: Record<string, Week>;
  draft: Line[];
  draftFor: string;
}
