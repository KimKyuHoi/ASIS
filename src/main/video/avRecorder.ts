import { stat } from 'node:fs/promises';
import { FFMPEG_BIN, hasAvfAudioInput } from './avfoundation';
import { audioOffsetSeconds, muxArgs, type AudioOptions } from './audioArgs';
import { ensureMicAccess } from './micAccess';
import {
  ScreenRecordManager,
  startCanceledError,
  type Rect,
  type RecordEngine,
  type RecordedVideo,
} from './screenRecord';
import { SystemAudioCaptureManager, type SystemAudioTrack } from './systemAudio';
import { removeTempFile } from './tempFile';
import { runProcess } from '../runProcess';
import { tMain } from '../i18n/strings';

const MIC_RETRY_WINDOW_MS = 3000;

export type AvStartOptions = {
  engine: RecordEngine;
  audio: AudioOptions;
  onWarning: (message: string) => void;
};

export class AvRecordManager {
  private readonly video = new ScreenRecordManager();
  private readonly system = new SystemAudioCaptureManager();
  private generation = 0;
  private micUsed = false;
  private warn: (message: string) => void = () => undefined;
  private current: { rect: Rect; engine: RecordEngine; startedAt: number } | null = null;
  onEarlyExit: ScreenRecordManager['onEarlyExit'] = null;

  constructor() {
    this.video.onEarlyExit = (error): void => {
      this.handleEarlyExit(error);
    };
  }

  async start(rect: Rect, options: AvStartOptions): Promise<void> {
    const generation = this.generation;
    this.warn = options.onWarning;
    const mic = options.audio.mic && await this.micAllowed();
    if (generation !== this.generation) throw startCanceledError();
    this.micUsed = mic;
    this.current = null;
    const systemStarted = options.audio.systemAudio
      ? this.startSystem(generation)
      : Promise.resolve();
    try {
      await this.video.start(rect, options.engine, mic);
      this.current = { rect, engine: options.engine, startedAt: Date.now() };
    } catch (err: unknown) {
      this.generation += 1;
      this.system.cancel();
      throw err;
    }
    await systemStarted;
  }

  async stop(): Promise<string> {
    this.generation += 1;
    this.current = null;
    const systemRequested = this.system.isActive();
    const systemStopped = this.system.stop();
    let video: RecordedVideo;
    try {
      video = await this.video.stop();
    } catch (err: unknown) {
      await discardTrack(await systemStopped);
      throw err;
    }
    const track = await systemStopped;
    if (!track) {
      if (systemRequested) this.warn(tMain().video.audio.systemLost);
      return video.path;
    }
    return this.mux(video, track);
  }

  async cancel(): Promise<void> {
    this.generation += 1;
    this.current = null;
    this.system.cancel();
    await this.video.cancel();
  }

  private async micAllowed(): Promise<boolean> {
    if (!(await ensureMicAccess())) {
      this.warn(tMain().video.audio.micDenied);
      return false;
    }
    if (!(await hasAvfAudioInput())) {
      this.warn(tMain().video.audio.noMicDevice);
      return false;
    }
    return true;
  }

  private handleEarlyExit(error: Error): void {
    const current = this.current;
    const retry = current !== null && this.micUsed &&
      Date.now() - current.startedAt < MIC_RETRY_WINDOW_MS;
    if (!retry) {
      this.onEarlyExit?.(error);
      return;
    }
    console.warn('[asis] 마이크 녹화가 시작 직후 종료 — 마이크 없이 재시작', error);
    this.micUsed = false;
    const generation = this.generation;
    this.video.cancel()
      .then(() => {
        if (generation !== this.generation) throw startCanceledError();
        return this.video.start(current.rect, current.engine, false);
      })
      .then(() => {
        this.current = { ...current, startedAt: Date.now() };
        this.warn(tMain().video.audio.micRetry);
      }, (err: unknown) => {
        if (generation !== this.generation) return;
        console.error('[asis] 마이크 없이 재시작도 실패', err);
        this.onEarlyExit?.(error);
      });
  }

  private async startSystem(generation: number): Promise<void> {
    try {
      await this.system.start();
    } catch (err: unknown) {
      console.warn('[asis] 시스템 오디오 헬퍼 시작 실패', err);
      if (generation === this.generation) this.warn(tMain().video.audio.systemStartFailed);
    }
  }

  private async mux(video: RecordedVideo, track: SystemAudioTrack): Promise<string> {
    const outputPath = video.path.replace(/\.mov$/, '-audio.mov');
    const args = muxArgs({
      videoPath: video.path,
      systemAudioPath: track.path,
      offsetSeconds: audioOffsetSeconds(video.start, track.first),
      videoHasMic: this.micUsed,
      outputPath,
    });
    try {
      const { code, stderr } = await runProcess(FFMPEG_BIN, args, 'ffmpeg(audio mux)');
      if (code !== 0 || !(await isNonEmpty(outputPath))) {
        throw new Error(`code ${String(code)}: ${stderr.split('\n').slice(-3).join(' ')}`);
      }
    } catch (err: unknown) {
      console.warn('[asis] 시스템 오디오 합치기 실패', err);
      this.warn(tMain().video.audio.muxFailed);
      await removeTempFile(outputPath);
      await removeTempFile(track.path);
      return video.path;
    }
    await removeTempFile(video.path);
    await removeTempFile(track.path);
    return outputPath;
  }
}

async function discardTrack(track: SystemAudioTrack | null): Promise<void> {
  if (track) await removeTempFile(track.path);
}

async function isNonEmpty(path: string): Promise<boolean> {
  try {
    return (await stat(path)).size > 0;
  } catch {
    return false;
  }
}
