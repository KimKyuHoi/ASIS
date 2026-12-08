import { contextBridge, ipcRenderer } from 'electron';

const compareCaptureBridge = {
  takeAfter: (): void => ipcRenderer.send('compare-capture:after'),
  cancel: (): void => ipcRenderer.send('compare-capture:cancel'),
  onBusy: (callback: () => void): (() => void) => {
    const handler = (): void => callback();
    ipcRenderer.on('compare-capture:busy', handler);
    return () => {
      ipcRenderer.removeListener('compare-capture:busy', handler);
    };
  },
};

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('compareCapture', compareCaptureBridge);
  } catch (err) {
    console.error('preload: compareCapture expose failed', err);
  }
}
