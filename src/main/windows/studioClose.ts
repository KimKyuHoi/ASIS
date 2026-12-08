import { dialog, type BrowserWindow } from 'electron';
import { tMain } from '../i18n/strings';
import { untilClosed } from '../gif-studio/replaceGuard';
import { hiddenWindows } from './hiddenWindows';

export async function askDiscardIfUnsaved(
  win: BrowserWindow,
  unsaved: boolean | Promise<boolean>,
  confirm: (win: BrowserWindow) => Promise<boolean>,
): Promise<boolean> {
  if (!(await unsaved) || win.isDestroyed()) return true;
  hiddenWindows.prepareShow(win);
  win.show();
  const discard = await untilClosed(win, confirm(win));
  if (win.isDestroyed()) return true;
  if (!discard) win.focus();
  return discard;
}

export async function confirmEditorDiscard(win: BrowserWindow): Promise<boolean> {
  const t = tMain().imageStudio;
  const { response } = await dialog.showMessageBox(win, {
    type: 'warning',
    message: t.closeConfirmTitle,
    detail: t.closeConfirmBody,
    buttons: [t.discardAndClose, t.cancel],
    defaultId: 1,
    cancelId: 1,
  });
  return response === 0;
}
