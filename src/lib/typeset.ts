export interface Row { text: string; size: number; stretch: number; keyword: string; width: number }
export interface Setting { rows: Row[]; height: number; baselines: number[] }

export const DISPLAY = '"Forme Display"';
const STRETCHES: [string, number][] = [
  ['ultra-condensed', 50], ['extra-condensed', 62.5], ['condensed', 75], ['semi-condensed', 87.5],
  ['normal', 100], ['semi-expanded', 112.5], ['expanded', 125], ['extra-expanded', 150],
];
let ctx: CanvasRenderingContext2D | null = null;
const memo = new Map<string, number>();

/** Older Safari can't set the letter width on a canvas, so rows there are fitted by size alone. */
const canStretch = () => 'fontStretch' in CanvasRenderingContext2D.prototype;
function setFont(c: CanvasRenderingContext2D, size: number, keyword: string) {
  c.font = `${size}px ${DISPLAY}, serif`;
  if (canStretch()) c.fontStretch = keyword as CanvasFontStretch;
}

function widthAt(text: string, keyword: string) {
  const k = keyword + text;
  const hit = memo.get(k);
  if (hit !== undefined) return hit;
  ctx ??= document.createElement('canvas').getContext('2d')!;
  setFont(ctx, 100, keyword);
  const w = ctx.measureText(text).width / 100;
  if (memo.size > 6000) memo.clear();
  memo.set(k, w);
  return w;
}

function fitRow(text: string, measure: number, target: number, max: number): Row & { cost: number } {
  let best: (Row & { cost: number }) | null = null;
  for (const [keyword, stretch] of canStretch() ? STRETCHES : STRETCHES.filter(([k]) => k === 'normal')) {
    const w = widthAt(text, keyword);
    const size = Math.min(max, measure / w);
    const cost = Math.log(size / target) ** 2 * 3 + (Math.log(stretch / 88) ** 2) * 0.35 + (size === max ? 0.02 : 0);
    if (!best || cost < best.cost) best = { text, size, stretch, keyword, width: size * w, cost };
  }
  return best!;
}

/** Breaks a phrase into rows and picks a width and size for each so that every row fills the measure. */
export function typeset(text: string, measure: number, target: number, max = target * 1.9, maxRows = 5): Setting {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return { rows: [], height: 0, baselines: [] };
  const n = words.length;
  const table: { cost: number; cut: number; row: Row }[][] = [];
  for (let r = 0; r < Math.min(maxRows, n); r++) {
    table.push([]);
    for (let j = 0; j < n; j++) {
      let best: { cost: number; cut: number; row: Row } | null = null;
      const lo = r === 0 ? 0 : r;
      for (let i = r === 0 ? 0 : j; i >= lo; i--) {
        const before = r === 0 ? 0 : table[r - 1][i - 1]?.cost;
        if (before === undefined) continue;
        const row = fitRow(words.slice(i, j + 1).join(' '), measure, target, max);
        const cost = before + row.cost + 0.05;
        if (!best || cost < best.cost) best = { cost, cut: i, row };
        if (r === 0) break;
      }
      table[r].push(best ?? { cost: Infinity, cut: 0, row: { text: '', size: 1, stretch: 100, keyword: 'normal', width: 0 } });
    }
  }
  let r = 0;
  for (let k = 1; k < table.length; k++) if (table[k][n - 1].cost < table[r][n - 1].cost) r = k;
  const rows: Row[] = [];
  let end = n - 1;
  for (let k = r; k >= 0; k--) {
    const cell = table[k][end];
    rows.unshift(cell.row);
    end = cell.cut - 1;
  }
  let y = 0;
  const baselines = rows.map((row, i) => {
    // A much larger row above needs extra room for its descenders.
    y += i === 0 ? row.size * 0.76 : Math.max(row.size * 0.9, rows[i - 1].size * 0.22 + row.size * 0.68);
    return y;
  });
  return { rows, height: y + rows[rows.length - 1].size * 0.24, baselines };
}

export function drawSetting(c: CanvasRenderingContext2D, s: Setting, x: number, y: number) {
  c.textBaseline = 'alphabetic';
  c.textAlign = 'left';
  s.rows.forEach((row, i) => {
    setFont(c, row.size, row.keyword);
    c.fillText(row.text, x, y + s.baselines[i]);
  });
}
