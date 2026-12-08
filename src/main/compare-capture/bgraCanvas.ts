export type Rgb = { r: number; g: number; b: number };
export type Area = { x: number; y: number; w: number; h: number };
type SourceBitmap = { data: Uint8Array; width: number; height: number };

const CHANNELS = 4;

const GLYPHS: Record<string, readonly string[]> = {
  'A': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  'B': ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  'E': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  'F': ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  'O': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  'R': ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  'T': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
};
export const GLYPH_W = 5;
export const GLYPH_H = 7;
const GLYPH_SPACING = 1;

function glyphOf(ch: string): readonly string[] {
  const glyph = GLYPHS[ch] as readonly string[] | undefined;
  if (!glyph) throw new Error(`bgraCanvas: 글꼴에 없는 글자 '${ch}'`);
  return glyph;
}

export function textWidth(text: string, scale: number): number {
  if (text.length === 0) return 0;
  return (text.length * (GLYPH_W + GLYPH_SPACING) - GLYPH_SPACING) * scale;
}

export class BgraCanvas {
  readonly data: Uint8Array;
  readonly width: number;
  readonly height: number;

  constructor(width: number, height: number) {
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
      throw new Error(`BgraCanvas: 잘못된 크기 ${width}x${height}`);
    }
    this.width = width;
    this.height = height;
    this.data = new Uint8Array(width * height * CHANNELS);
  }

  private clip(area: Area): { x0: number; y0: number; x1: number; y1: number } | null {
    const x0 = Math.max(0, Math.floor(area.x));
    const y0 = Math.max(0, Math.floor(area.y));
    const x1 = Math.min(this.width, Math.floor(area.x + area.w));
    const y1 = Math.min(this.height, Math.floor(area.y + area.h));
    return x0 < x1 && y0 < y1 ? { x0, y0, x1, y1 } : null;
  }

  fillRect(area: Area, color: Rgb): void {
    this.blendRect(area, color, 1);
  }

  blendRect(area: Area, color: Rgb, alpha: number): void {
    const c = this.clip(area);
    if (!c) return;
    const keep = 1 - alpha;
    for (let y = c.y0; y < c.y1; y++) {
      const end = (y * this.width + c.x1) * CHANNELS;
      for (let i = (y * this.width + c.x0) * CHANNELS; i < end; i += CHANNELS) {
        this.data[i] = Math.round(this.data[i] * keep + color.b * alpha);
        this.data[i + 1] = Math.round(this.data[i + 1] * keep + color.g * alpha);
        this.data[i + 2] = Math.round(this.data[i + 2] * keep + color.r * alpha);
        this.data[i + 3] = 255;
      }
    }
  }

  strokeRect(area: Area, thickness: number, color: Rgb): void {
    const t = Math.min(thickness, Math.floor(area.w / 2), Math.floor(area.h / 2));
    if (t <= 0) {
      this.fillRect(area, color);
      return;
    }
    this.fillRect({ x: area.x, y: area.y, w: area.w, h: t }, color);
    this.fillRect({ x: area.x, y: area.y + area.h - t, w: area.w, h: t }, color);
    this.fillRect({ x: area.x, y: area.y + t, w: t, h: area.h - t * 2 }, color);
    this.fillRect({ x: area.x + area.w - t, y: area.y + t, w: t, h: area.h - t * 2 }, color);
  }

  blit(src: SourceBitmap, at: { x: number; y: number }): void {
    if (src.data.length !== src.width * src.height * CHANNELS) {
      throw new Error(`BgraCanvas.blit: 원본 버퍼 크기 불일치 (${src.width}x${src.height})`);
    }
    const c = this.clip({ x: at.x, y: at.y, w: src.width, h: src.height });
    if (!c) return;
    const rowBytes = (c.x1 - c.x0) * CHANNELS;
    for (let y = c.y0; y < c.y1; y++) {
      const srcStart = ((y - at.y) * src.width + (c.x0 - at.x)) * CHANNELS;
      const dstStart = (y * this.width + c.x0) * CHANNELS;
      this.data.set(src.data.subarray(srcStart, srcStart + rowBytes), dstStart);
    }
  }

  drawText(text: string, at: { x: number; y: number; scale: number }, color: Rgb): void {
    for (let index = 0; index < text.length; index++) {
      const left = at.x + index * (GLYPH_W + GLYPH_SPACING) * at.scale;
      this.drawGlyph(glyphOf(text.charAt(index)), { x: left, y: at.y, scale: at.scale }, color);
    }
  }

  private drawGlyph(
    glyph: readonly string[],
    at: { x: number; y: number; scale: number },
    color: Rgb,
  ): void {
    const { scale } = at;
    for (let gy = 0; gy < glyph.length; gy++) {
      for (let gx = 0; gx < glyph[gy].length; gx++) {
        if (glyph[gy].charAt(gx) !== '#') continue;
        this.fillRect({ x: at.x + gx * scale, y: at.y + gy * scale, w: scale, h: scale }, color);
      }
    }
  }

  pixelAt(x: number, y: number): [number, number, number, number] {
    const i = (y * this.width + x) * CHANNELS;
    return [this.data[i + 2], this.data[i + 1], this.data[i], this.data[i + 3]];
  }
}
