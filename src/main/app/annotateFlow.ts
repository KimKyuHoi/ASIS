import log from 'electron-log/main';
import type { Rect as SelectionRect } from '../windows/selectionSession';
import { UserFacingError, userMessageOf } from '../userFacingError';
import { tMain } from '../i18n/strings';
import { annotateOverlay, editorWindow } from './managers';
import { notifyError, notifyInfo } from './notify';

export function openAnnotate(label: string, path: string, rect: SelectionRect): void {
  const { windowId: _windowId, ...box } = rect;
  annotateOverlay.show(path, box).then(
    (result) => {
      if (result.kind === 'copied') notifyInfo(tMain().capture.copiedToClipboard(label));
      if (result.kind === 'editor') openProjectInEditor(label, result.project);
    },
    (err: unknown) => {
      log.error(`[asis] ${label} 바로 주석 실패`, err);
      notifyError(tMain().capture.editorFailed(label, userMessageOf(err)));
    },
  );
}

function openProjectInEditor(
  label: string,
  project: Parameters<typeof editorWindow.showProject>[0],
): void {
  editorWindow.showProject(project).then(
    (editorResult) => {
      if (editorResult.kind === 'copied') notifyInfo(tMain().capture.copiedToClipboard(label));
    },
    (err: unknown) => {
      const detail = err instanceof UserFacingError ? err.detail : undefined;
      log.error('[asis] 바로 주석 → 에디터 열기 실패', detail ?? '', err);
      notifyError(tMain().capture.editorFailed(label, userMessageOf(err)));
    },
  );
}
