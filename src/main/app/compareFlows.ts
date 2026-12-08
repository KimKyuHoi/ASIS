import log from 'electron-log/main';
import { tMain } from '../i18n/strings';
import { userMessageOf } from '../userFacingError';
import type { CompareOutcome, CompareRect } from '../windows/compareCaptureWindow';
import { compareCaptureWindow, compareReviewWindow, editorWindow, selectionOverlay } from './managers';
import {
  OVERLAY_CLOSE_DELAY_MS,
  openInEditor,
  rejectIfRunning,
  whenCaptureAllowed,
} from './captureFlows';
import { notifyError } from './notify';

export const handleCompareCapture = (): void => {
  if (compareCaptureWindow.isActive()) {
    compareCaptureWindow.triggerAfter();
    return;
  }
  if (rejectIfRunning()) return;
  whenCaptureAllowed(() => {
    selectionOverlay.show().then(
      (result) => {
        if (result.kind !== 'selected') return;
        const { x, y, w, h } = result.rect;
        setTimeout(() => startCompare({ x, y, w, h }), OVERLAY_CLOSE_DELAY_MS);
      },
      (err: unknown) => {
        log.error('[asis] 비교 캡처 영역 선택 실패', err);
        notifyError(tMain().capture.regionSelectFailed(userMessageOf(err)));
      },
    );
  });
};

function startCompare(rect: CompareRect): void {
  compareCaptureWindow.start(rect).then(reportOutcome, (err: unknown) => {
    reportOutcome({ kind: 'failed', error: err });
  });
}

function reportFailure(error: unknown): void {
  log.error('[asis] 비교 캡처 실패', error);
  notifyError(tMain().compare.failed(userMessageOf(error)));
}

function openComposedInEditor(path: string): void {
  openInEditor(() => editorWindow.show(path), () => {
    const t = tMain().compare;
    return { label: t.label, openFailed: t.editorFailed };
  });
}

function reportOutcome(outcome: CompareOutcome): void {
  switch (outcome.kind) {
    case 'canceled':
      return;
    case 'failed':
      reportFailure(outcome.error);
      return;
    case 'captured':
      compareReviewWindow.open({
        before: outcome.before,
        after: outcome.after,
        pointWidth: outcome.pointWidth,
        openEditor: openComposedInEditor,
      }).catch(reportFailure);
      return;
    default: {
      const _exhaustive: never = outcome;
      throw new Error(`비교 캡처: 알 수 없는 결과 ${String(_exhaustive)}`);
    }
  }
}
