import { useEditorStore } from '../../editor/lib/store';
import { clearDecoded } from '../../editor/lib/decoded-images';
import { setEditorHotkeys } from '../../editor/lib/editor-hotkeys';
import { setLayout } from './layout-store';

export function initAnnotateIpc(): void {
  const api = window.annotate;
  api.onLoad(({ dataUrl, layout }) => {
    clearDecoded();
    setLayout(layout);
    useEditorStore.getState().loadImage(dataUrl, layout.image.w, layout.image.h);
  });
  window.editor.getHotkeys().then(setEditorHotkeys).catch((err: unknown) => {
    console.error('[asis annotate] getHotkeys 실패 — 기본 도구 단축키 사용', err);
  });
  api.ready();
}
