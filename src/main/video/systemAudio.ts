import { app } from 'electron';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { existsSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { parseFirstSampleLine, type AudioFirstSample } from './audioArgs';
import { removeTempFile } from './tempFile';

const READY_TIMEOUT_MS = 8000;
const STOP_TIMEOUT_MS = 5000;

export type SystemAudioTrack = { path: string; first: AudioFirstSample };

function sysAudioBinaryPath(): string {
  const prod = join(process.resourcesPath, 'asis-sysaudio');
  if (existsSync(prod)) return prod;
  return join(app.getAppPath(), 'resources', 'bin', 'asis-sysaudio');
}

export class SystemAudioCaptureManager {
  private child: ChildProcessWithoutNullStreams | null = null;
  private outputPath: string | null = null;
  private first: AudioFirstSample | null = null;
  private exitCode: number | null | undefined = undefined;
  private stderrBuf = '';

  isActive(): boolean {
    return this.outputPath !== null;
  }

  start(): Promise<void> {
    if (this.outputPath) throw new Error('SystemAudioCapture.start() — 이미 녹음 중');
    const bin = sysAudioBinaryPath();
    if (!existsSync(bin)) {
      return Promise.reject(new Error(`asis-sysaudio 없음: ${bin} — 'pnpm build:sysaudio' 필요`));
    }
    const outputPath = join(tmpdir(), `asis-sysaudio-${String(Date.now())}.m4a`);
    const child = spawn(bin, [outputPath]);
    this.child = child;
    this.outputPath = outputPath;
    this.first = null;
    this.exitCode = undefined;
    this.stderrBuf = '';

    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.cancel();
        reject(new Error('asis-sysaudio READY 시간 초과'));
      }, READY_TIMEOUT_MS);
      createInterface({ input: child.stdout }).on('line', (line) => {
        if (line.trim() === 'READY') {
          clearTimeout(timer);
          resolve();
          return;
        }
        const first = parseFirstSampleLine(line);
        if (first && this.child === child) this.first = first;
      });
      child.stderr.on('data', (chunk: Buffer) => {
        this.stderrBuf += chunk.toString();
      });
      child.once('error', (err) => {
        clearTimeout(timer);
        if (this.child === child) this.cancel();
        reject(err);
      });
      child.once('close', (code) => {
        clearTimeout(timer);
        if (this.child === child) {
          this.child = null;
          this.exitCode = code;
        }
        reject(new Error(`asis-sysaudio 시작 실패 (code ${String(code)}): ${this.stderrBuf.trim()}`));
      });
    });
  }

  async stop(): Promise<SystemAudioTrack | null> {
    const outputPath = this.outputPath;
    if (!outputPath) return null;
    const child = this.child;
    if (child) await requestStopAndWait(child);
    const ok = this.exitCode === 0 && this.first !== null;
    const first = this.first;
    this.reset();
    if (!ok || !first || !(await hasContent(outputPath))) {
      await removeTempFile(outputPath);
      return null;
    }
    return { path: outputPath, first };
  }

  cancel(): void {
    const outputPath = this.outputPath;
    this.child?.kill('SIGKILL');
    this.reset();
    if (outputPath) {
      removeTempFile(outputPath).catch((err: unknown) => {
        console.warn('[asis] 시스템 오디오 임시 파일 정리 실패', err);
      });
    }
  }

  private reset(): void {
    this.child = null;
    this.outputPath = null;
    this.first = null;
    this.stderrBuf = '';
  }
}

function requestStopAndWait(child: ChildProcessWithoutNullStreams): Promise<void> {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
    }, STOP_TIMEOUT_MS);
    child.once('close', () => {
      clearTimeout(timer);
      resolve();
    });
    child.stdin.on('error', (err) => {
      console.warn('[asis] asis-sysaudio stdin 쓰기 실패(이미 종료됨)', err);
    });
    child.stdin.write('q');
    child.stdin.end();
  });
}

async function hasContent(path: string): Promise<boolean> {
  try {
    return (await stat(path)).size > 0;
  } catch (err: unknown) {
    console.warn('[asis] 시스템 오디오 파일 확인 실패', err);
    return false;
  }
}
