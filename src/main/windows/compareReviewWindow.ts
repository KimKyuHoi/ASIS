import {
  BrowserWindow,
  clipboard,
  ipcMain,
  nativeTheme,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
} from 'electron';
import log from 'electron-log/main';
import { rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { composeCompareFiles, composeCompareImage } from '../compare-capture/compareImage';
import { buildReviewData } from '../compare-capture/compareReview';
import type { CompareReviewData } from '../compare-capture/types';
import { tMain } from '../i18n/strings';
import { userMessageOf, UserFacingError } from '../userFacingError';
import { loadRendererPage, preloadPath } from './common';
import { hiddenWindows } from './hiddenWindows';

const CHANNEL_GET = 'compare-review:get';
const CHANNEL_OPEN_EDITOR = 'compare-review:open-editor';
const CHANNEL_COPY = 'compare-review:copy';
const CHANNEL_CLOSE = 'compare-review:close';

type IpcEvent = IpcMainInvokeEvent | IpcMainEvent;

export type CompareReviewSource = {
  before: string;
  after: string;
  pointWidth: number;
  openEditor: (composedPath: string) => void;
};

async function forRenderer<T>(channel: string, action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (err) {
    const detail = err instanceof UserFacingError ? err.detail : undefined;
    log.error(`[asis] ${channel} 실패`, err, detail ?? '');
    throw new Error(userMessageOf(err));
  }
}

function removeSync(path: string): void {
  try {
    rmSync(path, { force: true });
  } catch (err) {
    log.warn('[compare] review tmp cleanup failed', path, err);
  }
}

export class CompareReviewWindowManager {
  private win: BrowserWindow | null = null;
  private source: CompareReviewSource | null = null;
  private data: CompareReviewData | null = null;
  private busy = false;

  constructor() {
    this.installIpc();
  }

  async open(source: CompareReviewSource): Promise<void> {
    this.dispose();
    this.source = source;
    let data: CompareReviewData;
    try {
      data = await buildReviewData(source, source.pointWidth);
    } catch (err) {
      if (this.source === source) this.dispose();
      throw err;
    }
    if (this.source !== source) return;
    this.data = data;
    this.createWindow();
  }

  closeForFeature(): Promise<boolean> {
    this.dispose();
    return Promise.resolve(true);
  }

  stop(): void {
    this.dispose();
  }

  private dispose(): void {
    const { win, source } = this;
    this.win = null;
    this.source = null;
    this.data = null;
    this.busy = false;
    if (win && !win.isDestroyed()) win.destroy();
    if (source) {
      removeSync(source.before);
      removeSync(source.after);
    }
  }

  private createWindow(): void {
    const win = new BrowserWindow({
      width: 1180,
      height: 820,
      minWidth: 720,
      minHeight: 480,
      show: false,
      title: tMain().compare.reviewTitle,
      backgroundColor: nativeTheme.shouldUseDarkColors ? '#1e1e1e' : '#ffffff',
      webPreferences: { preload: preloadPath(), sandbox: false },
    });
    hiddenWindows.hideOnMinimize(win);
    this.win = win;
    win.once('ready-to-show', () => {
      hiddenWindows.prepareShow(win);
      win.show();
      win.focus();
    });
    win.on('closed', () => {
      if (this.win !== win) return;
      this.win = null;
      this.dispose();
    });
    loadRendererPage(win, 'compare-review').catch((err: unknown) => {
      log.error('[asis] compareReviewWindow load failed', err);
      if (this.win === win) this.dispose();
    });
  }

  private requireSession(event: IpcEvent): { win: BrowserWindow; source: CompareReviewSource } {
    const { win, source } = this;
    if (!win || win.isDestroyed() || event.sender !== win.webContents || !source) {
      throw new Error('compare-review IPC — 열린 리뷰 창이 아닌 곳에서 호출됐다.');
    }
    return { win, source };
  }

  private async exclusive<T>(action: () => Promise<T>): Promise<T> {
    if (this.busy) throw new Error('compare-review — 이미 처리 중이다.');
    this.busy = true;
    try {
      return await action();
    } finally {
      this.busy = false;
    }
  }

  private installIpc(): void {
    ipcMain.handle(CHANNEL_GET, (event): CompareReviewData => {
      this.requireSession(event);
      const { data } = this;
      if (!data) throw new Error('compare-review:get — 리뷰 데이터가 없다.');
      return data;
    });
    ipcMain.handle(CHANNEL_OPEN_EDITOR, (event, highlight: boolean) =>
      forRenderer(CHANNEL_OPEN_EDITOR, () => this.openEditor(event, highlight)));
    ipcMain.handle(CHANNEL_COPY, (event, highlight: boolean) =>
      forRenderer(CHANNEL_COPY, () => this.copy(event, highlight)));
    ipcMain.on(CHANNEL_CLOSE, (event) => {
      const win = this.win;
      if (!win || win.isDestroyed() || event.sender !== win.webContents) {
        log.error('[asis] compare-review:close — 리뷰 창이 아닌 곳에서 호출됐다.');
        return;
      }
      win.close();
    });
  }

  private openEditor(event: IpcEvent, highlight: boolean): Promise<void> {
    const { source } = this.requireSession(event);
    return this.exclusive(async () => {
      const out = join(tmpdir(), `asis-compare-${String(Date.now())}.png`);
      await composeCompareFiles(
        { before: source.before, after: source.after, out },
        { pointWidth: source.pointWidth, highlight },
      );
      if (this.source !== source) {
        removeSync(out);
        return;
      }
      this.dispose();
      source.openEditor(out);
    });
  }

  private copy(event: IpcEvent, highlight: boolean): Promise<void> {
    const { source } = this.requireSession(event);
    return this.exclusive(() => {
      const { image } = composeCompareImage(source, { pointWidth: source.pointWidth, highlight });
      clipboard.writeImage(image);
      return Promise.resolve();
    });
  }
}
