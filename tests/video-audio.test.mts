import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  alignFilter,
  countAudioDevices,
  audioOffsetSeconds,
  avfInputSpec,
  micEncodeArgs,
  muxArgs,
  parseFfmpegStartSeconds,
  parseFirstSampleLine,
  screencaptureArgs,
} from '../src/main/video/audioArgs.ts';

test('avfInputSpec: 마이크 켜면 기본 입력 장치, 끄면 none', () => {
  assert.equal(avfInputSpec(2, true), '2:default');
  assert.equal(avfInputSpec(3, false), '3:none');
});

test('micEncodeArgs: 마이크일 때만 AAC 인코딩 인자', () => {
  assert.deepEqual(micEncodeArgs(false), []);
  assert.deepEqual(micEncodeArgs(true), ['-c:a', 'aac', '-b:a', '192k']);
});

test('screencaptureArgs: 마이크면 -g 를 -R 앞에 넣는다', () => {
  assert.deepEqual(screencaptureArgs('0,0,10,10', '/t/a.mov', false), [
    '-v', '-x', '-C', '-R0,0,10,10', '/t/a.mov',
  ]);
  assert.deepEqual(screencaptureArgs('0,0,10,10', '/t/a.mov', true), [
    '-v', '-x', '-C', '-g', '-R0,0,10,10', '/t/a.mov',
  ]);
});

test('parseFfmpegStartSeconds: avfoundation 입력의 start 를 읽는다', () => {
  const stderr = [
    "Input #0, avfoundation, from '2:none':",
    '  Duration: N/A, start: 437379.724000, bitrate: N/A',
    "Output #0, mov, to 'x.mov':",
  ].join('\n');
  assert.equal(parseFfmpegStartSeconds(stderr), 437379.724);
  assert.equal(parseFfmpegStartSeconds('no input line'), null);
  assert.equal(parseFfmpegStartSeconds("Input #0, mov, from 'a':\n  start: 1.0"), null);
});

test('parseFirstSampleLine: FIRST <host> <wall> 만 받는다', () => {
  assert.deepEqual(parseFirstSampleLine('FIRST 437436.049167 1796697525622'), {
    hostSeconds: 437436.049167,
    wallMs: 1796697525622,
  });
  assert.equal(parseFirstSampleLine('READY'), null);
  assert.equal(parseFirstSampleLine('FIRST abc 1'), null);
  assert.equal(parseFirstSampleLine('FIRST 1'), null);
});

test('audioOffsetSeconds: 같은 클럭끼리 비교한다', () => {
  const audio = { hostSeconds: 100.5, wallMs: 5_000 };
  assert.equal(audioOffsetSeconds({ kind: 'host', seconds: 100 }, audio), 0.5);
  assert.equal(audioOffsetSeconds({ kind: 'wall', ms: 5_250 }, audio), -0.25);
});

test('alignFilter: 늦게 시작한 오디오는 지연, 일찍 시작한 오디오는 앞을 자른다', () => {
  assert.equal(alignFilter(0.5), 'adelay=delays=500:all=1');
  assert.equal(alignFilter(0), 'adelay=delays=0:all=1');
  assert.equal(alignFilter(-0.25), 'atrim=start=0.250,asetpts=PTS-STARTPTS');
});

const plan = {
  videoPath: '/t/v.mov',
  systemAudioPath: '/t/s.m4a',
  offsetSeconds: 0.1,
  outputPath: '/t/out.mov',
};

test('muxArgs: 마이크 없으면 시스템 오디오만 정렬해 붙인다', () => {
  const args = muxArgs({ ...plan, videoHasMic: false });
  assert.equal(args[args.indexOf('-filter_complex') + 1], '[1:a]adelay=delays=100:all=1[aout]');
  assert.deepEqual(args.slice(args.indexOf('-map'), args.indexOf('-map') + 4), [
    '-map', '0:v', '-map', '[aout]',
  ]);
  assert.equal(args[args.indexOf('-c:v') + 1], 'copy');
  assert.equal(args.at(-1), '/t/out.mov');
});

test('muxArgs: 마이크가 있으면 amix 로 섞고 크기를 줄이지 않는다', () => {
  const args = muxArgs({ ...plan, videoHasMic: true });
  assert.equal(
    args[args.indexOf('-filter_complex') + 1],
    '[0:a]aformat=sample_rates=48000:channel_layouts=stereo[mic];' +
      '[1:a]adelay=delays=100:all=1,aformat=sample_rates=48000:channel_layouts=stereo[sys];' +
      '[mic][sys]amix=inputs=2:duration=first:normalize=0[aout]',
  );
});

test('countAudioDevices: 오디오 섹션의 장치 줄만 센다', () => {
  const listing = [
    '[AVFoundation indev @ 0x1] AVFoundation video devices:',
    '[AVFoundation indev @ 0x1] [0] MacBook Pro 카메라',
    '[AVFoundation indev @ 0x1] [2] Capture screen 0',
    '[AVFoundation indev @ 0x1] AVFoundation audio devices:',
    '[AVFoundation indev @ 0x1] [0] MacBook Pro 마이크',
    '[AVFoundation indev @ 0x1] [1] MILTON A.N.C.',
    ': Input/output error',
  ].join('\n');
  assert.equal(countAudioDevices(listing), 2);
  const noMic = listing.split('\n').slice(0, 4).concat(': Input/output error').join('\n');
  assert.equal(countAudioDevices(noMic), 0);
  assert.equal(countAudioDevices(''), 0);
});
