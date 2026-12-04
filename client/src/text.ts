// Crisp pixel text: Gelatin Mono baked once into a thresholded glyph atlas, then blitted with tinting.
export const INK = '#14110f', BONE = '#eadfc6', DIM = '#a89a84', GOLD = '#f0c766', RED = '#ec6960', BLOOD = '#842e38', PARCH = '#cbb38a', SEPIA = '#3b2a1a';
const CHARS = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') + '·×…—▲▼', EM = 16;
const IDX = new Map([...CHARS].map((c, i) => [c, i]));
let atlas: HTMLCanvasElement, adv = 6, cellW = 10, cellH = 12, base = 0;
const tinted = new Map<string, HTMLCanvasElement>();

export async function initText() {
  const face = new FontFace('Gelatin', 'url(fonts/GelatinMonoTTF.ttf)');
  await face.load(); (document as any).fonts.add(face);
  const c = document.createElement('canvas'); const x = c.getContext('2d')!;
  x.font = `${EM}px Gelatin`; adv = Math.round(x.measureText('M').width) || 6;
  cellW = adv + 4; cellH = 14; base = 1;
  c.width = cellW * CHARS.length; c.height = cellH;
  x.font = `${EM}px Gelatin`; x.textBaseline = 'top'; x.fillStyle = '#fff';
  [...CHARS].forEach((ch, i) => x.fillText(ch, i * cellW + 1, base));
  const d = x.getImageData(0, 0, c.width, c.height);
  for (let i = 3; i < d.data.length; i += 4) { const a = d.data[i]; d.data[i - 3] = d.data[i - 2] = d.data[i - 1] = 255; d.data[i] = a > 110 ? 255 : 0; }
  x.putImageData(d, 0, 0); atlas = c;
  // find the real top of capitals so y means "top of caps"
  let top = 0; outer: for (let yy = 0; yy < cellH; yy++) for (let xx = 0; xx < cellW; xx++) if (d.data[(yy * c.width + IDX.get('H')! * cellW + xx) * 4 + 3]) { top = yy; break outer; }
  base = top;
}
function tint(color: string) {
  let t = tinted.get(color); if (t) return t;
  t = document.createElement('canvas'); t.width = atlas.width; t.height = atlas.height;
  const x = t.getContext('2d')!; x.drawImage(atlas, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, t.width, t.height);
  tinted.set(color, t); return t;
}
export const textWidth = (s: string, scale = 1) => s.length * adv * scale;
export const LINE = 10;
export interface TextOpt { color?: string; align?: 'left' | 'center' | 'right'; outline?: string | false; scale?: number; alpha?: number }
export function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, o: TextOpt = {}) {
  s = s.toUpperCase();
  const sc = o.scale ?? 1, w = textWidth(s, sc);
  let X = Math.round(o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x), Y = Math.round(y);
  if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
  if (o.outline !== false && o.outline !== undefined) {
    const ink = tint(o.outline);
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) draw(ctx, ink, s, X + dx * sc, Y + dy * sc, sc);
  }
  draw(ctx, tint(o.color ?? BONE), s, X, Y, sc);
  if (o.alpha !== undefined) ctx.globalAlpha = 1;
  return w;
}
function draw(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, s: string, X: number, Y: number, sc: number) {
  for (let i = 0; i < s.length; i++) {
    const ci = IDX.get(s[i]); if (!ci) continue;
    ctx.drawImage(img, ci * cellW, base, cellW, cellH - base, X + i * adv * sc - sc, Y, cellW * sc, (cellH - base) * sc);
  }
}
// rich line: segments of [text, color]
export function rich(ctx: CanvasRenderingContext2D, segs: [string, string][], x: number, y: number, o: TextOpt = {}) {
  const total = segs.reduce((a, [s]) => a + textWidth(s, o.scale ?? 1), 0);
  let X = o.align === 'center' ? x - total / 2 : o.align === 'right' ? x - total : x;
  for (const [s, c] of segs) X += text(ctx, s, X, y, { ...o, align: 'left', color: c });
  return total;
}
