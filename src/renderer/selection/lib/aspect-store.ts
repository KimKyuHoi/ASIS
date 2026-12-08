import { DEFAULT_ASPECT_CHOICE, type AspectChoice } from '../../../shared/selection-aspect';

let current: AspectChoice = DEFAULT_ASPECT_CHOICE;
let changedLocally = false;
const listeners = new Set<() => void>();

function apply(next: AspectChoice): void {
  current = next;
  for (const listener of listeners) listener();
}

export function getAspectChoice(): AspectChoice {
  return current;
}

export function subscribeAspectChoice(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function setAspectChoice(next: AspectChoice): void {
  changedLocally = true;
  apply(next);
  window.selection.setAspect(next).catch((err: unknown) => {
    console.error('selection.setAspect rejected', err);
  });
}

export function initAspectStore(): void {
  window.selection.onAspectChanged(apply);
  window.selection.getAspect().then((stored) => {
    if (!changedLocally) apply(stored);
  }).catch((err: unknown) => {
    console.error('selection.getAspect rejected', err);
  });
}
