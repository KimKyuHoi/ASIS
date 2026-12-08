export const ASPECT_MODES = ['free', '16:9', '4:3', '1:1', 'custom'] as const;

export type AspectMode = (typeof ASPECT_MODES)[number];

export type AspectSize = { w: number; h: number };

export type AspectChoice = { mode: AspectMode; custom: AspectSize };

export const MAX_ASPECT_SPREAD = 100;

export const DEFAULT_ASPECT_CHOICE: AspectChoice = { mode: 'free', custom: { w: 3, h: 2 } };

function isAspectMode(value: unknown): value is AspectMode {
  return (ASPECT_MODES as readonly unknown[]).includes(value);
}

export function isValidAspectSize(w: number, h: number): boolean {
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return false;
  const ratio = w / h;
  return ratio <= MAX_ASPECT_SPREAD && ratio >= 1 / MAX_ASPECT_SPREAD;
}

export function isAspectChoice(value: unknown): value is AspectChoice {
  if (typeof value !== 'object' || value === null) return false;
  const { mode, custom } = value as { mode?: unknown; custom?: unknown };
  if (!isAspectMode(mode)) return false;
  if (typeof custom !== 'object' || custom === null) return false;
  const { w, h } = custom as { w?: unknown; h?: unknown };
  return typeof w === 'number' && typeof h === 'number' && isValidAspectSize(w, h);
}

export function aspectRatioOf(choice: AspectChoice): number | null {
  switch (choice.mode) {
    case 'free':
      return null;
    case '16:9':
      return 16 / 9;
    case '4:3':
      return 4 / 3;
    case '1:1':
      return 1;
    case 'custom':
      return choice.custom.w / choice.custom.h;
    default: {
      const exhaustive: never = choice.mode;
      return exhaustive;
    }
  }
}

const ASPECT_INPUT = /^\s*(\d+(?:\.\d+)?)\s*[:x×/]\s*(\d+(?:\.\d+)?)\s*$/i;

export function parseAspectInput(text: string): AspectSize | null {
  const match = ASPECT_INPUT.exec(text);
  if (!match) return null;
  const w = Number(match[1]);
  const h = Number(match[2]);
  return isValidAspectSize(w, h) ? { w, h } : null;
}

export function formatAspectSize(size: AspectSize): string {
  const fmt = (n: number): string => String(Math.round(n * 100) / 100);
  return `${fmt(size.w)}:${fmt(size.h)}`;
}
