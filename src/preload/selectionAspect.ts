import { ipcRenderer, type IpcRendererEvent } from 'electron';
import type { AspectChoice } from '../shared/selection-aspect';

export const selectionAspectBridge = {
  getAspect: (): Promise<AspectChoice> => ipcRenderer.invoke('selection:get-aspect'),
  setAspect: (choice: AspectChoice): Promise<void> =>
    ipcRenderer.invoke('selection:set-aspect', choice),
  onAspectChanged: (callback: (choice: AspectChoice) => void): (() => void) => {
    const handler = (_event: IpcRendererEvent, choice: AspectChoice): void => {
      callback(choice);
    };
    ipcRenderer.on('selection:aspect-changed', handler);
    return () => ipcRenderer.removeListener('selection:aspect-changed', handler);
  },
};
