import log from 'electron-log/main';
import { compareReviewWindow, editorWindow, gifStudioWindow, runningFeatures } from './managers';

export type StudioKind = 'image' | 'gif' | 'compare';

const closers: Record<StudioKind, () => Promise<boolean>> = {
  image: () => editorWindow.closeForFeature(),
  gif: () => gifStudioWindow.closeForFeature(),
  compare: () => compareReviewWindow.closeForFeature(),
};

function closeStudios(kinds: readonly StudioKind[]): Promise<boolean> {
  return kinds.reduce<Promise<boolean>>(
    (prev, kind) => prev.then((ok) => (ok ? closers[kind]() : false)),
    Promise.resolve(true),
  );
}

export function exclusiveOf(
  run: () => void,
  kinds: readonly StudioKind[] = ['image', 'gif', 'compare'],
): () => void {
  return () => {
    if (runningFeatures().length > 0) {
      run();
      return;
    }
    closeStudios(kinds).then(
      (closed) => {
        if (closed) run();
      },
      (err: unknown) => {
        log.error('[asis] 스튜디오 닫기 실패 — 기능 시작을 건너뜀', err);
      },
    );
  };
}
