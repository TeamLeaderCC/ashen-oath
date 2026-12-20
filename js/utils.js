export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const normalize = (x, y) => {
  const d = Math.hypot(x, y) || 1;
  return { x: x / d, y: y / d };
};
export const rand = (min, max) => min + Math.random() * (max - min);
export const choose = arr => arr[Math.floor(Math.random() * arr.length)];
export const formatTime = seconds => {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(Math.floor(safe % 60)).padStart(2, '0')}`;
};
export const segmentCircle = (x1, y1, x2, y2, cx, cy, r) => {
  const dx = x2 - x1, dy = y2 - y1, l = dx * dx + dy * dy || 1;
  const t = clamp(((cx - x1) * dx + (cy - y1) * dy) / l, 0, 1);
  const px = x1 + t * dx, py = y1 + t * dy;
  return Math.hypot(cx - px, cy - py) <= r;
};
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const deepClone = obj => JSON.parse(JSON.stringify(obj));
