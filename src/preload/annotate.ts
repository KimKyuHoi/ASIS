import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron';
import type { AnnotateAPI, AnnotateLoadPayload } from '../shared/annotate';

const annotateBridge: AnnotateAPI = {
  onLoad: (callback) => {
    const handler = (_event: IpcRendererEvent, payload: AnnotateLoadPayload): void => {
      callback(payload);
    };
    ipcRenderer.on('annotate:load', handler);
    return () => ipcRenderer.removeListener('annotate:load', handler);
  },
  ready: () => ipcRenderer.send('annotate:ready'),
  copy: (dataUrl, project) => ipcRenderer.invoke('annotate:copy', dataUrl, project),
  saveFolder: (dataUrl) => ipcRenderer.invoke('annotate:save-folder', dataUrl),
  pin: (...args) => ipcRenderer.invoke('annotate:pin', ...args),
  openEditor: (project) => ipcRenderer.invoke('annotate:open-editor', project),
  close: () => ipcRenderer.send('annotate:close'),
};

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('annotate', annotateBridge);
  } catch (err) {
    console.error('preload: annotate expose failed', err);
  }
}
