// The melt shape used everywhere: a flat area whose lower edge hangs in drips.
// Each edge is a list of [width, length] pairs. Even entries are drips, odd
// entries are the gaps between them. Widths are relative; lengths are 0 to 1.
// A gap's length lets it start a little lower, so the edge is never level.
export const EDGES = {
  a: [[10, 0.42], [6, 0.5], [3.5, 0.9], [9, 0], [5, 0.3], [5, 0.8], [12, 0.55], [7, 0], [3, 0.72], [6, 0.7], [6, 1], [10, 0.1], [4, 0.32], [5, 0.6], [9, 0.62], [8, 0], [6, 0.4]],
  b: [[5, 0.35], [8, 0.4], [9, 0.8], [6, 0], [3.5, 0.5], [9, 0.6], [6.5, 1], [7, 0], [11, 0.3], [6, 0.8], [3.5, 0.7], [8, 0.2], [6, 0.4]],
  c: [[8, 0.7], [6, 0.4], [4, 0.3], [8, 0], [6, 1], [7, 0.6], [9, 0.45]],
  d: [[9, 0.42], [7, 0.3], [4.5, 1], [8, 0], [11, 0.32], [6, 0.6], [6, 0.72]]
};

const round = (n) => Math.round(n * 10) / 10;

// y is where the flat part ends; reach is how far the longest drip hangs below it.
// sway lets each drip run at its own pace while the melt is moving.
// blob gives it soft, uneven sides and top instead of straight ones.
export function meltPath({ width, y, reach, edge, top = -20, sway = 0, blob = false }) {
  const total = edge.reduce((sum, [w]) => sum + w, 0);
  const unit = width / total;
  const radius = Math.max(...edge.map(([w]) => w)) * unit * 0.5;
  let x = 0;

  // Where a gap meets the drips beside it.
  const shoulder = (i) => {
    const gap = edge[i];
    return gap ? y + (gap[0] * unit) / 2 + gap[1] * reach * 0.25 : y + radius;
  };

  let d = `M0 ${blob ? round(shoulder(1)) : top}`;

  edge.forEach(([w, length], i) => {
    const end = x + w * unit;
    if (i % 2 === 0) {
      // Wide at the root, thinner at the neck, round at the tip.
      const pinch = w * unit * 0.13;
      const r = (w * unit) / 2 - pinch;
      const run = length * reach * (1 + sway * Math.sin(i * 2.4 + sway * 6));
      const tip = y + radius * 2 + run;
      const left = shoulder(i - 1);
      const right = shoulder(i + 1);
      const l = x + pinch;
      const e = end - pinch;
      const neck = tip - r;
      d += `L${round(x)} ${round(left)}`;
      d += `C${round(x)} ${round(left + (neck - left) * 0.35)} ${round(l + pinch * 0.6)} ${round(left + (neck - left) * 0.6)} ${round(l)} ${round(neck)}`;
      d += `C${round(l - pinch * 0.3)} ${round(tip + r / 3)} ${round(e + pinch * 0.3)} ${round(tip + r / 3)} ${round(e)} ${round(neck)}`;
      d += `C${round(e - pinch * 0.6)} ${round(right + (neck - right) * 0.6)} ${round(end)} ${round(right + (neck - right) * 0.35)} ${round(end)} ${round(right)}`;
    } else {
      const r = (w * unit) / 2;
      const foot = shoulder(i);
      d += `C${round(x)} ${round(foot - r * 1.33)} ${round(end)} ${round(foot - r * 1.33)} ${round(end)} ${round(foot)}`;
    }
    x = end;
  });

  if (blob) {
    // Points as fractions of the width and of y: up the right side, along the top, down the left.
    const at = (px, py) => `${round(px * width)} ${round(py * y)}`;
    return `${d}C${at(1.035, 0.74)} ${at(0.985, 0.6)} ${at(1.015, 0.38)}`
      + `C${at(1.05, 0.08)} ${at(0.93, -0.06)} ${at(0.78, 0.01)}`
      + `C${at(0.63, 0.08)} ${at(0.55, -0.09)} ${at(0.38, -0.03)}`
      + `C${at(0.24, 0.02)} ${at(0.14, -0.08)} ${at(0.05, 0.06)}`
      + `C${at(-0.045, 0.21)} ${at(0.02, 0.44)} ${at(-0.015, 0.63)}`
      + `C${at(-0.035, 0.78)} 0 ${round(y * 0.86)} 0 ${round(shoulder(1))}Z`;
  }
  return `${d}L${round(width)} ${top}Z`;
}

// A melt pouring down over a box. progress 0 shows nothing, 1 covers it all.
export function pourPath({ width, height, progress, edge, reach }) {
  const widest = Math.max(...edge.map(([w]) => w)) / edge.reduce((sum, [w]) => sum + w, 0);
  const lead = reach * 1.4 + widest * width;
  const y = -lead - 2 + progress * (height + lead + 4);
  // Drips stretch as the melt speeds up, then the flat edge catches up.
  const stretch = 0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, progress * 1.1));
  return meltPath({ width, y, reach: reach * stretch, edge, top: -lead * 2 - 40, sway: 0.35 * Math.sin(Math.PI * progress) });
}
