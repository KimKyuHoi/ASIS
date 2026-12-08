import type {
  GifCropRect,
  GifExportOptions,
  GifStudioMedia,
} from '../../../main/gif-studio/types';
import type { Size } from './region-crop';

/** main/gif-studio/gifExport.ts 의 검증 범위와 맞춘다. */
const SIZE_MIN = 16;
const SIZE_MAX = 4096;
export const FPS_MIN = 1;
export const FPS_MAX = 50;
export const SPEED_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4] as const;
/** Dimensions 드롭다운 — 원본 대비 배율. */
export const DIMENSION_SCALES = [1, 0.75, 0.5, 0.33, 0.25] as const;
/** 트림 최소 길이 (초) — 핸들이 겹쳐 0 길이가 되지 않게. */
export const MIN_TRIM = 0.1;

export type ExportSettings = {
  width: number;
  height: number;
  fps: number;
  quality: number;
  speed: number;
};

const DEFAULT_VIDEO_FPS = 10;

function fitSize(source: Size): Size {
  const scale = Math.min(1, SIZE_MAX / Math.max(source.width, source.height));
  return scaledSize(source, scale);
}

export function scaledSize(source: Size, scale: number): Size {
  return {
    width: clampSize(Math.round(source.width * scale)),
    height: clampSize(Math.round(source.height * scale)),
  };
}

export function outputSizeFor(current: Size, prev: Size, next: Size): Size {
  const matched = DIMENSION_SCALES.find((scale) => {
    const size = scaledSize(prev, scale);
    return size.width === current.width && size.height === current.height;
  });
  return matched === undefined || matched === 1 ? fitSize(next) : scaledSize(next, matched);
}

export function clampSize(value: number): number {
  return Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round(value)));
}

export function defaultSettings(media: GifStudioMedia): ExportSettings {
  // GIF 는 원본 프레임 간격을 지키고(녹화 GIF 그대로), 영상은 GIF 용으로 낮춘다.
  // fps 를 모르면(null) 영상 기본값 — 배너에 없을 뿐 오류는 아니다.
  const sourceFps = media.fps === null ? DEFAULT_VIDEO_FPS : Math.round(media.fps);
  const fps = media.kind === 'gif'
    ? Math.min(FPS_MAX, Math.max(FPS_MIN, sourceFps))
    : Math.min(DEFAULT_VIDEO_FPS, Math.max(FPS_MIN, sourceFps));
  return {
    ...fitSize(media),
    fps,
    quality: 80,
    speed: 1,
  };
}

/** 내보낸 GIF 의 재생 길이 (초). */
export function outputDuration(start: number, end: number, s: ExportSettings): number {
  return (end - start) / s.speed;
}

/**
 * 예상 파일 크기 — 실측(ffmpeg testsrc, 품질 50~100)에서 프레임·픽셀당 0.065~0.09 B 를
 * 근거로 한 대략값. 화면 녹화처럼 변화가 적으면 훨씬 작아진다 → UI 에 "약" 으로 표시.
 */
export function estimateBytes(start: number, end: number, s: ExportSettings): number {
  const frames = Math.max(1, Math.ceil(outputDuration(start, end, s) * s.fps));
  const bytesPerPixel = 0.04 + 0.05 * (s.quality / 100);
  return Math.round(frames * s.width * s.height * bytesPerPixel);
}

export function toExportOptions(
  range: { start: number; end: number },
  s: ExportSettings,
  crop: GifCropRect | null,
): GifExportOptions {
  return {
    start: range.start,
    end: range.end,
    width: s.width,
    height: s.height,
    fps: s.fps,
    quality: s.quality,
    speed: s.speed,
    crop,
  };
}
