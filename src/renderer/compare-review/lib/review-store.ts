import type { CompareReviewBox } from '../../../main/compare-capture/types';
import { errorMessage } from './error-message';

export type ReviewImages = {
  beforeUrl: string;
  afterUrl: string;
  maskUrl: string;
  width: number;
  height: number;
  unit: number;
  boxes: CompareReviewBox[];
};

export type ReviewData =
  | { status: 'loading' } |
  { status: 'ready'; images: ReviewImages } |
  { status: 'error'; message: string };

let current: ReviewData = { status: 'loading' };
let initialized = false;
const listeners = new Set<() => void>();

export function getReviewData(): ReviewData {
  return current;
}

export function subscribeReviewData(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function commit(next: ReviewData): void {
  current = next;
  for (const listener of listeners) listener();
}

function pngUrl(bytes: Uint8Array<ArrayBuffer>): string {
  return URL.createObjectURL(new Blob([bytes], { type: 'image/png' }));
}

export function initReviewData(): void {
  if (initialized) return;
  initialized = true;
  window.compareReview.get().then((data) => {
    commit({
      status: 'ready',
      images: {
        beforeUrl: pngUrl(data.before),
        afterUrl: pngUrl(data.after),
        maskUrl: pngUrl(data.mask),
        width: data.width,
        height: data.height,
        unit: data.unit,
        boxes: data.boxes,
      },
    });
  }).catch((err: unknown) => {
    commit({ status: 'error', message: errorMessage(err) });
  });
}
