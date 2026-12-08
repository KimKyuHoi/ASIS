import type { AnnotateLayout } from './annotate-layout';

export type AnnotateLoadPayload = { dataUrl: string; layout: AnnotateLayout };

export type AnnotateAPI = {
  onLoad: (callback: (payload: AnnotateLoadPayload) => void) => () => void;
  ready: () => void;
  copy: (dataUrl: string, project: unknown) => Promise<void>;
  saveFolder: (dataUrl: string) => Promise<{ path: string }>;
  pin: (...args: [dataUrl: string, w: number, h: number, project: unknown]) => Promise<void>;
  openEditor: (project: unknown) => Promise<void>;
  close: () => void;
};
