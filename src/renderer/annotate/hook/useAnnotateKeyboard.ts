import { useEffect, useEffectEvent } from 'react';
import { codeToKeyName } from '../../../shared/key-name';
import { useEditorStore } from '../../editor/lib/store';
import { toolForKeyName } from '../../editor/lib/editor-hotkeys';
import { commandForKey, isAnnotateTool } from '../lib/annotate-keys';
import type { AnnotateActions } from './useAnnotateActions';

function switchToolByCode(code: string): boolean {
  const keyName = codeToKeyName(code);
  const tool = keyName === null ? null : toolForKeyName(keyName);
  if (tool === null || !isAnnotateTool(tool)) return false;
  useEditorStore.getState().setTool(tool);
  return true;
}

export function useAnnotateKeyboard(actions: AnnotateActions): void {
  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    const st = useEditorStore.getState();
    if (st.editingId !== null) return;
    const meta = e.metaKey || e.ctrlKey;
    const input = { key: e.key, code: e.code, meta, shift: e.shiftKey, alt: e.altKey };
    const cmd = commandForKey(input, st.selectedIds.length > 0);
    if (cmd === null) return;
    if (typeof cmd === 'object') {
      if (switchToolByCode(cmd.code)) e.preventDefault();
      return;
    }
    e.preventDefault();
    const run: Record<typeof cmd, () => void> = {
      escape: actions.escape,
      copy: actions.copy,
      save: actions.save,
      undo: st.undo,
      redo: st.redo,
      delete: st.deleteSelected,
    };
    run[cmd]();
  });

  useEffect(() => {
    const handle = (e: KeyboardEvent): void => onKeyDown(e);
    window.addEventListener('keydown', handle, true);
    return () => window.removeEventListener('keydown', handle, true);
  }, []);
}
