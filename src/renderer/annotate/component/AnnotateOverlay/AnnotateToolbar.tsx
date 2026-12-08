import type { CSSProperties, JSX } from 'react';
import { Button } from '../../../design-system/component';
import { useLanguage } from '../../../../shared/i18n/use-language';
import { editorStrings } from '../../../editor/lib/strings';
import { PALETTE, useEditorStore } from '../../../editor/lib/store';
import { useEditorHotkeys } from '../../../editor/hook/useEditorHotkeys';
import { useToolbarStyle } from '../../../editor/hook/useToolbarStyle';
import { ToolButton, ToolbarButton } from '../../../editor/component/Toolbar/Buttons';
import {
  PinIcon,
  RedoIcon,
  SaveFolderIcon,
  UndoIcon,
} from '../../../editor/component/Toolbar/Icons';
import { ANNOTATE_TOOLS } from '../../lib/annotate-keys';
import { annotateStrings } from '../../lib/strings';
import type { AnnotateActions } from '../../hook/useAnnotateActions';

const COLORS = [0, 2, 3, 4, 6, 9, 11].map((index) => PALETTE[index]);

function ToolRow(): JSX.Element {
  const t = editorStrings[useLanguage()];
  const hotkeys = useEditorHotkeys();
  const tool = useEditorStore((s) => s.tool);
  const setTool = useEditorStore((s) => s.setTool);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const canUndo = useEditorStore((s) => s.past.length > 0);
  const canRedo = useEditorStore((s) => s.future.length > 0);
  return (
    <div className="annotate-toolbar__row">
      {ANNOTATE_TOOLS.map((item) => (
        <ToolButton
          key={item}
          label={t.tool[item]}
          shortcut={hotkeys[item]}
          active={tool === item}
          onClick={(): void => setTool(item)}
        />
      ))}
      <div className="toolbar__spacer" />
      <ToolbarButton label={t.toolbar.undo} shortcut="⌘Z" disabled={!canUndo} onClick={undo}>
        <UndoIcon />
      </ToolbarButton>
      <ToolbarButton label={t.toolbar.redo} shortcut="⌘⇧Z" disabled={!canRedo} onClick={redo}>
        <RedoIcon />
      </ToolbarButton>
    </div>
  );
}

function Colors(): JSX.Element {
  const t = editorStrings[useLanguage()];
  const style = useToolbarStyle();
  return (
    <div className="toolbar__group toolbar__group--colors">
      {COLORS.map((c) => (
        <button
          key={c}
          type="button"
          className={`color ${style.color === c ? 'color--active' : ''}`}
          style={{ background: c }}
          onClick={(): void => style.setColor(c)}
          aria-label={t.toolbar.colorLabel(c)}
        />
      ))}
    </div>
  );
}

function noticeText(
  notice: NonNullable<AnnotateActions['notice']>,
  t: (typeof annotateStrings)['ko'],
): string {
  if (notice === 'esc') return t.escConfirm;
  return notice === 'saved' ? t.saved : t.actionFailed;
}

export function AnnotateToolbar({
  position,
  actions,
}: {
  position: { x: number; y: number };
  actions: AnnotateActions;
}): JSX.Element {
  const te = editorStrings[useLanguage()];
  const t = annotateStrings[useLanguage()];
  const style: CSSProperties = { transform: `translate(${position.x}px, ${position.y}px)` };
  return (
    <div
      className="toolbar annotate-toolbar"
      style={style}
      role="toolbar"
      aria-label={t.toolbarLabel}
      onMouseDown={(e): void => {
        e.nativeEvent.stopImmediatePropagation();
      }}
    >
      <ToolRow />
      <div className="annotate-toolbar__row">
        {actions.notice === null ? <Colors /> : (
          <span className="annotate-toolbar__notice" role="status">
            {noticeText(actions.notice, t)}
          </span>
        )}
        <div className="toolbar__spacer" />
        <ToolbarButton label={t.save} shortcut="⌘S" disabled={false} onClick={actions.save}>
          <SaveFolderIcon />
        </ToolbarButton>
        <button
          type="button"
          className="iconbtn"
          onClick={actions.pin}
          aria-label={te.toolbar.pin}
          title={te.toolbar.pin}
        >
          <PinIcon />
        </button>
        <Button variant="plain" onClick={actions.openEditor}>{t.openEditor}</Button>
        <Button variant="secondary" onClick={actions.close} title={t.close}>
          {te.toolbar.cancel}
        </Button>
        <Button variant="primary" onClick={actions.copy}>
          {t.copy}
          <span className="action__hint">⌘C</span>
        </Button>
      </div>
    </div>
  );
}
