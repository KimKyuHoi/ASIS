import { ASPECT_MODES, type AspectMode } from '../../../shared/selection-aspect';

export function aspectModeForKey(key: string): AspectMode | null {
  if (!/^[1-9]$/.test(key)) return null;
  const index = Number(key) - 1;
  return index < ASPECT_MODES.length ? ASPECT_MODES[index] : null;
}

export function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement && target.type === 'text';
}
