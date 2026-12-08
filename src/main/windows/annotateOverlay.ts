import { BrowserWindow, ipcMain, screen, type IpcMainEvent, type IpcMainInvokeEvent } from 'electron';
import log from 'electron-log/main';
import { readFile, unlink } from 'node:fs/promises';
import { configureFloatingWindow, loadRendererPage, preloadPath } from './common';
import { copyComposed, recordPinned } from './editorSessionIpc';
import { saveToFolder } from './editorSave';
import { layoutAnnotate, type AnnotateLayout, type Box } from '../../shared/annotate-layout';
import { parseEditorProject, type EditorProjectData } from '../../shared/editor-project';
import type { AnnotateLoadPayload } from '../../shared/annotate';

export type AnnotateResult =
  | { kind: 'copied' } |
  { kind: 'pinned' } |
  { kind: 'closed' } |
  { kind: 'editor'; project: EditorProjectData };

const CH = {
  ready: 'annotate:ready',
  load: 'annotate:load',
  copy: 'annotate:copy',
  pin: 'annotate:pin',
  saveFolder: 'annotate:save-folder',
  openEditor: 'annotate:open-editor',
  close: 'annotate:close',
} as const;

type PinHandler = (dataUrl: string, w: number, h: number) => void;

type Session = {
  win: BrowserWindow;
  payload: AnnotateLoadPayload;
  sessionKey: string;
  settle: (result: AnnotateResult) => void;
};

async function readCaptureDataUrl(path: string): Promise<string> {
  try {
    const bytes = await readFile(path);
    return `data:image/png;base64,${bytes.toString('base64')}`;
  } finally {
    unlink(path).catch((err: unknown) => log.warn('[asis] annotate tmp cleanup failed', err));
  }
}

function createAnnotateWindow(bounds: Box): BrowserWindow {
  const win = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.w,
    height: bounds.h,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    alwaysOnTop: true,
    fullscreenable: false,
    resizable: false,
    movable: false,
    hasShadow: false,
    roundedCorners: false,
    skipTaskbar: true,
    hiddenInMissionControl: true,
    acceptFirstMouse: true,
    type: 'panel',
    webPreferences: { preload: preloadPath(), sandbox: false },
  });
  configureFloatingWindow(win);
  return win;
}

function workAreaBox(rect: Box): Box {
  const { workArea } = screen.getDisplayMatching({
    x: Math.round(rect.x),
    y: Math.round(rect.y),
    width: Math.max(1, Math.round(rect.w)),
    height: Math.max(1, Math.round(rect.h)),
  });
  return { x: workArea.x, y: workArea.y, w: workArea.width, h: workArea.height };
}

export class AnnotateOverlayManager {
  private session: Session | null = null;
  private ipcInstalled = false;
  private pinHandler: PinHandler | null = null;

  setPinHandler(handler: PinHandler): void {
    this.pinHandler = handler;
  }

  isActive(): boolean {
    return this.session !== null;
  }

  async show(imagePath: string, rect: Box): Promise<AnnotateResult> {
    const dataUrl = await readCaptureDataUrl(imagePath);
    this.installIpc();
    this.session?.settle({ kind: 'closed' });
    const layout: AnnotateLayout = layoutAnnotate(rect, workAreaBox(rect));
    const win = createAnnotateWindow(layout.window);
    const sessionKey = `annotate-${String(Date.now())}-${String(Math.random()).slice(2, 8)}`;
    return new Promise<AnnotateResult>((resolve) => {
      const settle = (result: AnnotateResult): void => {
        if (this.session?.win !== win) return;
        this.session = null;
        if (!win.isDestroyed()) win.close();
        resolve(result);
      };
      this.session = { win, payload: { dataUrl, layout }, sessionKey, settle };
      win.once('closed', () => settle({ kind: 'closed' }));
      loadRendererPage(win, 'annotate').catch((err: unknown) => {
        log.error('[asis] annotate 창 로드 실패', err);
        settle({ kind: 'closed' });
      });
    });
  }

  stop(): void {
    this.session?.settle({ kind: 'closed' });
  }

  private sessionOf(event: IpcMainEvent | IpcMainInvokeEvent): Session | null {
    const session = this.session;
    if (!session || session.win.isDestroyed()) return null;
    return event.sender === session.win.webContents ? session : null;
  }

  private requireSession(event: IpcMainInvokeEvent): Session {
    const session = this.sessionOf(event);
    if (!session) throw new Error('annotate: 활성 세션이 아닌 창의 요청');
    return session;
  }

  private installIpc(): void {
    if (this.ipcInstalled) return;
    this.ipcInstalled = true;
    ipcMain.on(CH.ready, (event) => {
      const session = this.sessionOf(event);
      if (!session) return;
      session.win.webContents.send(CH.load, session.payload);
      session.win.showInactive();
      session.win.focus();
    });
    ipcMain.on(CH.close, (event) => {
      this.sessionOf(event)?.settle({ kind: 'closed' });
    });
    ipcMain.handle(CH.copy, (event, dataUrl: string, project: unknown) => {
      const session = this.requireSession(event);
      copyComposed(dataUrl, { project, sessionKey: session.sessionKey });
      session.settle({ kind: 'copied' });
    });
    ipcMain.handle(CH.saveFolder, (event, dataUrl: string) => {
      this.requireSession(event);
      return saveToFolder(dataUrl);
    });
    ipcMain.handle(
      CH.pin,
      (event, ...[dataUrl, w, h, project]: [string, number, number, unknown]) => {
        const session = this.requireSession(event);
        if (!this.pinHandler) throw new Error('annotate: pinHandler 미설정 — managers.ts 확인');
        this.pinHandler(dataUrl, w, h);
        recordPinned(dataUrl, { width: w, height: h }, {
          project,
          sessionKey: session.sessionKey,
        });
        session.settle({ kind: 'pinned' });
      },
    );
    ipcMain.handle(CH.openEditor, (event, project: unknown) => {
      const session = this.requireSession(event);
      session.settle({ kind: 'editor', project: parseEditorProject(project) });
    });
  }
}
