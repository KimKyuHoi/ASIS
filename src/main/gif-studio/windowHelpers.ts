import log from 'electron-log/main';
import { FfmpegCanceledError } from './ffmpeg';
import { isEnoent } from './exportTarget';
import { UserFacingError, userMessageOf } from '../userFacingError';

export async function forRenderer<T>(channel: string, action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (err) {
    if (err instanceof FfmpegCanceledError) throw err;
    const detail = err instanceof UserFacingError ? err.detail : undefined;
    log.error(`[asis] ${channel} 실패`, err, detail ?? '');
    throw new Error(userMessageOf(err));
  }
}

export function safeSync(action: () => void): void {
  try {
    action();
  } catch (err) {
    if (!isEnoent(err)) log.warn('[asis] gifStudio cleanup failed', err);
  }
}
