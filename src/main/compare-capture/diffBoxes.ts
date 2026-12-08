export type Bitmap = { data: Uint8Array; width: number; height: number };

export type Box = { x: number; y: number; w: number; h: number };

export type DiffOptions = {
  cellSize: number;
  threshold: number;
  minPixelsPerCell: number;
  mergeGap: number;
};

export const DEFAULT_DIFF_OPTIONS: DiffOptions = {
  cellSize: 16,
  threshold: 24,
  minPixelsPerCell: 3,
  mergeGap: 16,
};

const CHANNELS = 4;

export function assertBitmap(bitmap: Bitmap, label: string): void {
  const expected = bitmap.width * bitmap.height * CHANNELS;
  if (bitmap.width <= 0 || bitmap.height <= 0 || bitmap.data.length !== expected) {
    throw new Error(
      `${label}: 비트맵 크기 불일치 (${bitmap.width}x${bitmap.height}, ` +
      `버퍼 ${bitmap.data.length}B, 기대 ${expected}B)`,
    );
  }
}

function pixelDelta(a: Uint8Array, b: Uint8Array, i: number): number {
  let max = 0;
  for (let c = 0; c < CHANNELS; c++) max = Math.max(max, Math.abs(a[i + c] - b[i + c]));
  return max;
}

export type CellGrid = { cols: number; rows: number; cells: Uint8Array };

export function changedCellGrid(before: Bitmap, after: Bitmap, opts: DiffOptions): CellGrid {
  assertBitmap(before, 'before');
  assertBitmap(after, 'after');
  if (before.width !== after.width || before.height !== after.height) {
    throw new Error(
      `before/after 크기가 다름: ${before.width}x${before.height} vs ${after.width}x${after.height}`,
    );
  }
  const { width, height } = before;
  const cols = Math.ceil(width / opts.cellSize);
  const rows = Math.ceil(height / opts.cellSize);
  const counts = new Uint32Array(cols * rows);
  for (let y = 0; y < height; y++) {
    const rowBase = Math.floor(y / opts.cellSize) * cols;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * CHANNELS;
      if (pixelDelta(before.data, after.data, i) > opts.threshold) {
        counts[rowBase + Math.floor(x / opts.cellSize)]++;
      }
    }
  }
  const cells = new Uint8Array(cols * rows);
  for (let k = 0; k < counts.length; k++) {
    cells[k] = counts[k] >= opts.minPixelsPerCell ? 1 : 0;
  }
  return { cols, rows, cells };
}

type CellRange = { c0: number; r0: number; c1: number; r1: number };

class CellClusterer {
  private readonly grid: CellGrid;
  private readonly visited: Uint8Array;
  private readonly stack: number[] = [];

  constructor(grid: CellGrid) {
    this.grid = grid;
    this.visited = new Uint8Array(grid.cells.length);
  }

  run(): CellRange[] {
    const ranges: CellRange[] = [];
    const { cells } = this.grid;
    for (let k = 0; k < cells.length; k++) {
      if (cells[k] === 1 && this.visited[k] === 0) ranges.push(this.flood(k));
    }
    return ranges;
  }

  private flood(start: number): CellRange {
    const { cols } = this.grid;
    const c0 = start % cols;
    const r0 = Math.floor(start / cols);
    const range: CellRange = { c0, r0, c1: c0, r1: r0 };
    this.visit(start);
    for (let k = this.stack.pop(); k !== undefined; k = this.stack.pop()) {
      const c = k % cols;
      const r = Math.floor(k / cols);
      range.c0 = Math.min(range.c0, c);
      range.c1 = Math.max(range.c1, c);
      range.r0 = Math.min(range.r0, r);
      range.r1 = Math.max(range.r1, r);
      this.visitNeighbors(c, r);
    }
    return range;
  }

  private visit(k: number): void {
    this.visited[k] = 1;
    this.stack.push(k);
  }

  private visitNeighbors(c: number, r: number): void {
    const { cols, rows, cells } = this.grid;
    for (let nr = Math.max(0, r - 1); nr <= Math.min(rows - 1, r + 1); nr++) {
      for (let nc = Math.max(0, c - 1); nc <= Math.min(cols - 1, c + 1); nc++) {
        const nk = nr * cols + nc;
        if (cells[nk] === 1 && this.visited[nk] === 0) this.visit(nk);
      }
    }
  }
}

export function clusterCells(grid: CellGrid): CellRange[] {
  return new CellClusterer(grid).run();
}

function gapBetween(a: Box, b: Box): number {
  const dx = Math.max(0, Math.max(a.x, b.x) - Math.min(a.x + a.w, b.x + b.w));
  const dy = Math.max(0, Math.max(a.y, b.y) - Math.min(a.y + a.h, b.y + b.h));
  return Math.max(dx, dy);
}

function unionBox(a: Box, b: Box): Box {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    w: Math.max(a.x + a.w, b.x + b.w) - x,
    h: Math.max(a.y + a.h, b.y + b.h) - y,
  };
}

function findNearPair(boxes: readonly Box[], gap: number): [number, number] | null {
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (gapBetween(boxes[i], boxes[j]) <= gap) return [i, j];
    }
  }
  return null;
}

export function mergeNearBoxes(boxes: readonly Box[], gap: number): Box[] {
  const out = [...boxes];
  for (let pair = findNearPair(out, gap); pair; pair = findNearPair(out, gap)) {
    const [i, j] = pair;
    out[i] = unionBox(out[i], out[j]);
    out.splice(j, 1);
  }
  return out.sort((a, b) => a.y - b.y || a.x - b.x);
}

export function findChangedBoxes(
  before: Bitmap,
  after: Bitmap,
  opts: DiffOptions = DEFAULT_DIFF_OPTIONS,
): Box[] {
  const grid = changedCellGrid(before, after, opts);
  const boxes = clusterCells(grid).map((range): Box => {
    const x = range.c0 * opts.cellSize;
    const y = range.r0 * opts.cellSize;
    return {
      x,
      y,
      w: Math.min((range.c1 + 1) * opts.cellSize, before.width) - x,
      h: Math.min((range.r1 + 1) * opts.cellSize, before.height) - y,
    };
  });
  return mergeNearBoxes(boxes, opts.mergeGap);
}
