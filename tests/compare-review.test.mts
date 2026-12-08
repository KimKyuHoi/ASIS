import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  buildDiffMask,
  changedPixelFlags,
  dilateFlags,
  type MaskBitmap,
} from '../src/main/compare-capture/diffMask.ts';
import {
  INITIAL_VIEW,
  keyCommandOf,
  reviewViewReducer,
  showsDiffOn,
} from '../src/renderer/compare-review/lib/review-view.ts';
import { frameStyle } from '../src/renderer/compare-review/lib/frame-style.ts';

const COLOR = { r: 0, g: 229, b: 214 };

function solid(width: number, height: number, gray = 255): MaskBitmap {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = gray;
    data[i + 1] = gray;
    data[i + 2] = gray;
    data[i + 3] = 255;
  }
  return { data, width, height };
}

function poke(src: MaskBitmap, at: { x: number; y: number }, bgr: number[]): MaskBitmap {
  const data = new Uint8Array(src.data);
  const i = (at.y * src.width + at.x) * 4;
  data[i] = bgr[0];
  data[i + 1] = bgr[1];
  data[i + 2] = bgr[2];
  return { data, width: src.width, height: src.height };
}

function pixel(mask: MaskBitmap, x: number, y: number): number[] {
  const i = (y * mask.width + x) * 4;
  return [...mask.data.subarray(i, i + 4)];
}

test('diffMask: 같은 이미지면 바뀐 픽셀 0, 마스크는 전부 투명', () => {
  const a = solid(6, 4);
  const mask = buildDiffMask(a, solid(6, 4), { threshold: 24, spread: 0, color: COLOR });
  assert.equal(mask.changedPixels, 0);
  assert.equal(mask.data.length, 6 * 4 * 4);
  assert.ok(mask.data.every((v) => v === 0));
});

test('diffMask: threshold 이하 차이(안티앨리어싱 오차)는 무시하고 초과만 잡는다', () => {
  const before = solid(4, 4, 200);
  const small = poke(before, { x: 1, y: 1 }, [224, 200, 200]);
  assert.equal(changedPixelFlags(before, small, 24).count, 0);
  const big = poke(before, { x: 1, y: 1 }, [225, 200, 200]);
  const { flags, count } = changedPixelFlags(before, big, 24);
  assert.equal(count, 1);
  assert.equal(flags[1 * 4 + 1], 1);
});

test('diffMask: 알파 채널 차이도 바뀐 픽셀로 본다', () => {
  const before = solid(2, 1);
  const after = solid(2, 1);
  after.data[3] = 0;
  assert.equal(changedPixelFlags(before, after, 24).count, 1);
});

test('diffMask: 바뀐 픽셀은 BGRA 순서의 불투명 강조색, 나머지는 (0,0,0,0)', () => {
  const before = solid(3, 3);
  const after = poke(before, { x: 2, y: 0 }, [0, 0, 0]);
  const mask = buildDiffMask(before, after, { threshold: 24, spread: 0, color: COLOR });
  assert.equal(mask.changedPixels, 1);
  assert.deepEqual(pixel(mask, 2, 0), [COLOR.b, COLOR.g, COLOR.r, 255]);
  assert.deepEqual(pixel(mask, 1, 0), [0, 0, 0, 0]);
  assert.deepEqual(pixel(mask, 2, 1), [0, 0, 0, 0]);
});

test('diffMask: spread 는 정사각형으로 넓히고 이미지 경계에서 잘린다, changedPixels 는 넓히기 전 수', () => {
  const before = solid(7, 7);
  const after = poke(before, { x: 3, y: 3 }, [0, 0, 0]);
  const mask = buildDiffMask(before, after, { threshold: 24, spread: 2, color: COLOR });
  assert.equal(mask.changedPixels, 1);
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 7; x++) {
      const inside = Math.abs(x - 3) <= 2 && Math.abs(y - 3) <= 2;
      assert.equal(pixel(mask, x, y)[3], inside ? 255 : 0, `(${x},${y})`);
    }
  }
  const corner = poke(before, { x: 6, y: 0 }, [0, 0, 0]);
  const cm = buildDiffMask(before, corner, { threshold: 24, spread: 1, color: COLOR });
  assert.equal(pixel(cm, 0, 1)[3], 0);
  assert.equal(pixel(cm, 5, 1)[3], 255);
  assert.equal(pixel(cm, 6, 1)[3], 255);
});

test('dilateFlags: radius 0 은 원본 그대로, 잘못된 radius·길이는 throw', () => {
  const flags = new Uint8Array([0, 1, 0, 0]);
  assert.equal(dilateFlags(flags, { width: 4, height: 1 }, 0), flags);
  assert.deepEqual([...dilateFlags(flags, { width: 4, height: 1 }, 1)], [1, 1, 1, 0]);
  assert.throws(() => dilateFlags(flags, { width: 4, height: 1 }, -1), /radius/);
  assert.throws(() => dilateFlags(flags, { width: 4, height: 1 }, 1.5), /radius/);
  assert.throws(() => dilateFlags(flags, { width: 3, height: 1 }, 1), /길이/);
});

test('diffMask: 크기가 다르거나 버퍼가 어긋나면 throw (조용히 엉뚱한 픽셀 금지)', () => {
  assert.throws(() => changedPixelFlags(solid(2, 2), solid(3, 2), 24), /크기가 다름/);
  const broken = { data: new Uint8Array(5), width: 2, height: 2 };
  assert.throws(() => changedPixelFlags(broken, solid(2, 2), 24), /크기 불일치/);
});

test('reviewView: 기본은 나란히 + 차이 강조 켜짐', () => {
  assert.deepEqual(INITIAL_VIEW, { mode: 'side', shown: 'after', diff: true });
});

test('reviewView: flip 은 전환 모드로 들어가며 보이는 쪽을 뒤집는다', () => {
  const flipped = reviewViewReducer(INITIAL_VIEW, { type: 'flip' });
  assert.deepEqual(flipped, { mode: 'flip', shown: 'before', diff: true });
  const back = reviewViewReducer(flipped, { type: 'flip' });
  assert.equal(back.shown, 'after');
  const side = reviewViewReducer(flipped, { type: 'setMode', mode: 'side' });
  assert.deepEqual(side, { mode: 'side', shown: 'before', diff: true });
});

test('reviewView: 같은 값 설정은 같은 객체를 돌려준다 (불필요한 리렌더 없음)', () => {
  assert.equal(reviewViewReducer(INITIAL_VIEW, { type: 'setMode', mode: 'side' }), INITIAL_VIEW);
  assert.equal(reviewViewReducer(INITIAL_VIEW, { type: 'setDiff', diff: true }), INITIAL_VIEW);
  assert.equal(reviewViewReducer(INITIAL_VIEW, { type: 'toggleDiff' }).diff, false);
});

test('reviewView: 차이 강조는 나란히면 After 만, 전환이면 보이는 쪽, 꺼지면 어디에도 없다', () => {
  assert.equal(showsDiffOn(INITIAL_VIEW, 'after'), true);
  assert.equal(showsDiffOn(INITIAL_VIEW, 'before'), false);
  const flip = { mode: 'flip', shown: 'before', diff: true } as const;
  assert.equal(showsDiffOn(flip, 'before'), true);
  assert.equal(showsDiffOn({ ...flip, diff: false }, 'before'), false);
});

test('keyCommandOf: Space 전환·D 차이 강조·ESC 닫기, 수정키·반복은 무시', () => {
  type Extra = { repeat?: boolean; modified?: boolean };
  const key = (code: string, k: string, extra: Extra = {}): ReturnType<typeof keyCommandOf> =>
    keyCommandOf({
      code,
      key: k,
      repeat: extra.repeat ?? false,
      modified: extra.modified ?? false,
    });
  assert.equal(key('Space', ' '), 'flip');
  assert.equal(key('KeyD', 'd'), 'toggleDiff');
  assert.equal(key('KeyD', 'ㅇ'), 'toggleDiff');
  assert.equal(key('Escape', 'Escape'), 'close');
  assert.equal(key('Escape', 'Escape', { repeat: true }), 'close');
  assert.equal(key('Space', ' ', { repeat: true }), null);
  assert.equal(key('KeyD', 'd', { modified: true }), null);
  assert.equal(key('KeyC', 'c'), null);
});

test('frameStyle: 비율·논리 너비 변수, 잘못된 크기는 throw', () => {
  const style = frameStyle({ width: 1000, height: 500, unit: 2 }) as Record<string, string>;
  assert.equal(style['--review-ratio'], '1000 / 500');
  assert.equal(style['--review-ratio-num'], '2');
  assert.equal(style['--review-logical-w'], '500px');
  assert.throws(() => frameStyle({ width: 0, height: 5, unit: 2 }), /잘못된 크기/);
});
