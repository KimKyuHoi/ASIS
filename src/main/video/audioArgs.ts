export type AudioOptions = { mic: boolean; systemAudio: boolean };

const AAC_BITRATE = '192k';
const STEREO_48K = 'aformat=sample_rates=48000:channel_layouts=stereo';

export function avfInputSpec(videoIndex: number, mic: boolean): string {
  return `${String(videoIndex)}:${mic ? 'default' : 'none'}`;
}

export function micEncodeArgs(mic: boolean): string[] {
  return mic ? ['-c:a', 'aac', '-b:a', AAC_BITRATE] : [];
}

export function screencaptureArgs(region: string, outputPath: string, mic: boolean): string[] {
  return ['-v', '-x', '-C', ...(mic ? ['-g'] : []), `-R${region}`, outputPath];
}

const FFMPEG_START = /Input #0, avfoundation[\s\S]*?start: (-?\d+(?:\.\d+)?)/;

export function parseFfmpegStartSeconds(stderr: string): number | null {
  const m = FFMPEG_START.exec(stderr);
  if (!m) return null;
  const value = Number(m[1]);
  return Number.isFinite(value) ? value : null;
}

export type AudioFirstSample = { hostSeconds: number; wallMs: number };

export function parseFirstSampleLine(line: string): AudioFirstSample | null {
  const parts = line.trim().split(/\s+/);
  if (parts.length !== 3 || parts[0] !== 'FIRST') return null;
  const hostSeconds = Number(parts[1]);
  const wallMs = Number(parts[2]);
  if (!Number.isFinite(hostSeconds) || !Number.isFinite(wallMs)) return null;
  return { hostSeconds, wallMs };
}

export type VideoStartClock =
  | { kind: 'host'; seconds: number } |
  { kind: 'wall'; ms: number };

export function audioOffsetSeconds(video: VideoStartClock, audio: AudioFirstSample): number {
  if (video.kind === 'host') return audio.hostSeconds - video.seconds;
  return (audio.wallMs - video.ms) / 1000;
}

export function alignFilter(offsetSeconds: number): string {
  if (offsetSeconds >= 0) {
    const ms = Math.round(offsetSeconds * 1000);
    return `adelay=delays=${String(ms)}:all=1`;
  }
  return `atrim=start=${(-offsetSeconds).toFixed(3)},asetpts=PTS-STARTPTS`;
}

export type MuxPlan = {
  videoPath: string;
  systemAudioPath: string;
  offsetSeconds: number;
  videoHasMic: boolean;
  outputPath: string;
};

export function muxArgs(plan: MuxPlan): string[] {
  const aligned = `[1:a]${alignFilter(plan.offsetSeconds)}`;
  const graph = plan.videoHasMic
    ? `[0:a]${STEREO_48K}[mic];${aligned},${STEREO_48K}[sys];` +
      '[mic][sys]amix=inputs=2:duration=first:normalize=0[aout]'
    : `${aligned}[aout]`;
  return [
    '-hide_banner',
    '-y',
    '-i', plan.videoPath,
    '-i', plan.systemAudioPath,
    '-filter_complex', graph,
    '-map', '0:v',
    '-map', '[aout]',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', AAC_BITRATE,
    '-shortest',
    '-movflags', '+faststart',
    plan.outputPath,
  ];
}

const AUDIO_SECTION = 'AVFoundation audio devices:';
const DEVICE_LINE = /\] \[\d+\] /;

export function countAudioDevices(stderr: string): number {
  const lines = stderr.split('\n');
  const start = lines.findIndex((line) => line.includes(AUDIO_SECTION));
  if (start < 0) return 0;
  let count = 0;
  for (const line of lines.slice(start + 1)) {
    if (!DEVICE_LINE.test(line)) break;
    count += 1;
  }
  return count;
}
