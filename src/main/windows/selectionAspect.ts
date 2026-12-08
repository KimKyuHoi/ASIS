import { BrowserWindow, ipcMain } from 'electron';
import { loadSelectionAspect, settingsStore } from '../settings';
import { isAspectChoice, type AspectChoice } from '../../shared/selection-aspect';

const CHANNEL_GET = 'selection:get-aspect';
const CHANNEL_SET = 'selection:set-aspect';
const CHANNEL_CHANGED = 'selection:aspect-changed';

export function registerSelectionAspectIpc(): void {
  ipcMain.handle(CHANNEL_GET, (): AspectChoice => loadSelectionAspect());
  ipcMain.handle(CHANNEL_SET, (_event, choice: unknown) => {
    if (!isAspectChoice(choice)) {
      throw new Error(`selection:set-aspect — invalid aspect choice: ${JSON.stringify(choice)}`);
    }
    settingsStore.set('selectionAspect', choice);
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) win.webContents.send(CHANNEL_CHANGED, choice);
    }
  });
}
