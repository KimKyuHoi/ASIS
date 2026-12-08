import { BrowserWindow, ipcMain, screen, type IpcMainEvent } from 'electron';
import log from 'electron-log/main';
import { rmSync } from 'node:fs';
import { unlink } from 'node:fs/promises';
import { captureRegion } from '../capture/capture';
import { configureFloatingWindow, loadRendererPage, preloadPath } from './common';
import { pickRecorderPlacement } from './recorderPlacement';
import { recordingRegionOverlay } from './recordingRegionOverlay';
import { claimEsc, type EscClaim } from './escClaim';

const CHANNEL_AFTER = 'compare-capture:after';
const CHANNEL_CANCEL = 'compare-capture:cancel';
const CHANNEL_BUSY = 'compare-capture:busy';

const PILL_W = 460;
const PILL_H = 38;
const INNER_PILL_MARGIN = 24;

export type CompareRect = { x: number; y: number; w: number; h: number };

export type CompareOutcome =
  | { kind: 'captured'; before: string; after: string; pointWidth: number } |
  { kind: 'canceled' } |
  { kind: 'failed'; error: unknown };

type Choice = 'after' | 'cancel';

class CompareSession {
  private choose: ((choice: Choice) => void) | null = null;
  private win: BrowserWindow | null = null;
  readonly tmpPaths: string[] = [];

  constructor(readonly rect: CompareRect) {}

  decide(choice: Choice): void {
    if (this.choose) this.choose(choice);
  }

  waitForChoice(): Promise<Choice> {
    return new Promise<Choice>((resolve) => {
      const win = createPillWindow(this.rect);
      this.win = win;
      const onAfter = (event: IpcMainEvent): void => {
        if (event.sender === win.webContents) this.decide('after');
      };
      const onCancel = (event: IpcMainEvent): void => {
        if (event.sender === win.webContents) this.decide('cancel');
      };
      const onClosed = (): void => this.decide('cancel');
      const esc: EscClaim = claimEsc(() => this.decide('cancel'));
      this.choose = (choice): void => {
        this.choose = null;
        ipcMain.removeListener(CHANNEL_AFTER, onAfter);
        ipcMain.removeListener(CHANNEL_CANCEL, onCancel);
        if (!win.isDestroyed()) win.removeListener('closed', onClosed);
        esc.release();
        resolve(choice);
      };
      ipcMain.on(CHANNEL_AFTER, onAfter);
      ipcMain.on(CHANNEL_CANCEL, onCancel);
      win.on('closed', onClosed);
      recordingRegionOverlay.show(this.rect);
      loadRendererPage(win, 'compare-capture').catch((err: unknown) => {
        log.error('[compare] pill load failed', err);
        this.decide('cancel');
      });
    });
  }

  markBusy(): void {
    recordingRegionOverlay.hide();
    if (this.win && !this.win.isDestroyed()) this.win.webContents.send(CHANNEL_BUSY);
  }

  closeUi(): void {
    this.decide('cancel');
    recordingRegionOverlay.hide();
    const { win } = this;
    this.win = null;
    if (win && !win.isDestroyed()) win.close();
  }

  removeTmpSync(): void {
    for (const path of this.tmpPaths.splice(0)) rmSync(path, { force: true });
  }
}

export class CompareCaptureWindowManager {
  private session: CompareSession | null = null;
  onActiveChange: () => void = () => undefined;

  isActive(): boolean {
    return this.session !== null;
  }

  triggerAfter(): void {
    if (this.session) this.session.decide('after');
  }

  async start(rect: CompareRect): Promise<CompareOutcome> {
    if (this.session) return { kind: 'canceled' };
    const session = new CompareSession(rect);
    this.session = session;
    this.onActiveChange();
    try {
      return await this.run(session);
    } catch (err) {
      return { kind: 'failed', error: err };
    } finally {
      session.closeUi();
      removeTmp(session.tmpPaths.splice(0));
      if (this.session === session) this.session = null;
      this.onActiveChange();
    }
  }

  stop(): void {
    const session = this.session;
    if (!session) return;
    session.closeUi();
    session.removeTmpSync();
    this.session = null;
  }

  private async run(session: CompareSession): Promise<CompareOutcome> {
    const { rect } = session;
    const before = await captureRegion(rect);
    if (before.kind !== 'success') return { kind: 'canceled' };
    session.tmpPaths.push(before.path);
    if (this.session !== session) return { kind: 'canceled' };

    const choice = await session.waitForChoice();
    if (choice === 'cancel') return { kind: 'canceled' };

    session.markBusy();
    const after = await captureRegion(rect);
    if (after.kind !== 'success') return { kind: 'canceled' };
    session.tmpPaths.push(after.path);
    if (this.session !== session) return { kind: 'canceled' };

    session.tmpPaths.splice(0);
    return { kind: 'captured', before: before.path, after: after.path, pointWidth: rect.w };
  }
}

function removeTmp(paths: string[]): void {
  for (const path of paths) {
    unlink(path).catch((err: unknown) => {
      if (!(err instanceof Error && 'code' in err && err.code === 'ENOENT')) {
        log.warn('[compare] tmp cleanup failed', path, err);
      }
    });
  }
}

function createPillWindow(rect: CompareRect): BrowserWindow {
  const size = { w: PILL_W, h: PILL_H };
  const placement = pickRecorderPlacement(rect, size, screen.getAllDisplays());
  const pos = placement.hidden
    ? {
      x: Math.round(rect.x + (rect.w - PILL_W) / 2),
      y: Math.round(rect.y + rect.h - PILL_H - INNER_PILL_MARGIN),
    }
    : { x: placement.x, y: placement.y };
  const win = new BrowserWindow({
    width: PILL_W,
    height: PILL_H,
    x: pos.x,
    y: pos.y,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    hasShadow: false,
    resizable: false,
    skipTaskbar: true,
    backgroundColor: '#00000000',
    show: false,
    acceptFirstMouse: true,
    webPreferences: { preload: preloadPath(), sandbox: false },
  });
  configureFloatingWindow(win);
  win.setContentProtection(true);
  win.showInactive();
  return win;
}
