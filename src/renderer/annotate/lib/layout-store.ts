import type { AnnotateLayout } from '../../../shared/annotate-layout';

let current: AnnotateLayout | null = null;
const listeners = new Set<() => void>();

export function getLayout(): AnnotateLayout | null {
  return current;
}

export function setLayout(next: AnnotateLayout): void {
  current = next;
  for (const listener of listeners) listener();
}

export function subscribeLayout(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
