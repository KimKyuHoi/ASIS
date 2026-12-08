import { contextBridge, ipcRenderer } from 'electron';
import type { CompareReviewAPI, CompareReviewData } from '../main/compare-capture/types';

const compareReviewBridge: CompareReviewAPI = {
  get: (): Promise<CompareReviewData> => ipcRenderer.invoke('compare-review:get'),
  openInEditor: (highlight: boolean): Promise<void> =>
    ipcRenderer.invoke('compare-review:open-editor', highlight),
  copy: (highlight: boolean): Promise<void> => ipcRenderer.invoke('compare-review:copy', highlight),
  close: (): void => ipcRenderer.send('compare-review:close'),
};

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('compareReview', compareReviewBridge);
  } catch (err) {
    console.error('preload: compareReview expose failed', err);
  }
}
