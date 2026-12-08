import assert from 'node:assert/strict';
import { test } from 'node:test';
import { constrainToAspect } from '../src/renderer/selection/lib/aspect-ratio.ts';
import {
  aspectRatioOf,
  formatAspectSize,
  isAspectChoice,
  parseAspectInput,
} from '../src/shared/selection-aspect.ts';

const viewport = { width: 1000, height: 800 };
const at = (x: number, y: number): { x: number; y: number } => ({ x, y });

function sizeOf(start: { x: number; y: number }, end: { x: number; y: number }): [number, number] {
  return [Math.abs(end.x - start.x), Math.abs(end.y - start.y)];
}

test('크기 0 드래그 → anchor 그대로', () => {
  const end = constrainToAspect(at(100, 100), at(100, 100), { ratio: 16 / 9, viewport });
  assert.deepEqual(end, at(100, 100));
});

test('4개 사분면 — 드래그 방향을 따르고 1:1 유지', () => {
  const start = at(500, 400);
  const cases: [{ x: number; y: number }, { x: number; y: number }][] = [
    [at(600, 450), at(600, 500)], // 오른쪽 아래 — 더 멀리 간 축(x=100)을 따른다
    [at(400, 450), at(400, 500)], // 왼쪽 아래
    [at(450, 300), at(400, 300)], // 왼쪽 위 — y 축(100)이 더 멀다
    [at(560, 340), at(560, 340)], // 오른쪽 위 — 정확히 1:1
  ];
  for (const [cursor, expected] of cases) {
    assert.deepEqual(constrainToAspect(start, cursor, { ratio: 1, viewport }), expected);
  }
});

test('16:9 — 세로로 더 끌면 세로 기준으로 가로가 늘어난다', () => {
  const start = at(0, 0);
  const end = constrainToAspect(start, at(10, 90), { ratio: 16 / 9, viewport });
  assert.deepEqual(sizeOf(start, end), [160, 90]);
});

test('화면 오른쪽 끝 — 비율을 유지한 채 남은 가로로 줄인다', () => {
  const start = at(900, 100);
  const end = constrainToAspect(start, at(2000, 150), { ratio: 2, viewport });
  assert.deepEqual(end, at(1000, 150));
});

test('화면 아래 끝 — 남은 세로가 가로를 제한한다', () => {
  const start = at(100, 700);
  const end = constrainToAspect(start, at(900, 790), { ratio: 4 / 3, viewport });
  assert.deepEqual(end, at(233, 800));
});

test('왼쪽 위 모서리 — 음수 방향도 0 경계에서 멈춘다', () => {
  const start = at(50, 300);
  const end = constrainToAspect(start, at(-500, -500), { ratio: 1, viewport });
  assert.deepEqual(end, at(0, 250));
});

test('anchor 가 화면 밖(음수 여유) → 크기 0', () => {
  const end = constrainToAspect(at(1200, 100), at(1300, 200), { ratio: 1, viewport });
  assert.deepEqual(end, at(1200, 100));
});

test('정수 px — 끝점 좌표는 anchor 가 정수면 정수', () => {
  const end = constrainToAspect(at(10, 10), at(333, 77), { ratio: 16 / 9, viewport });
  assert.ok(Number.isInteger(end.x) && Number.isInteger(end.y));
  assert.ok(end.x <= viewport.width && end.y <= viewport.height);
});

test('사용자 지정 극단 비율 100:1 · 1:100 도 화면 안에 들어간다', () => {
  const wide = constrainToAspect(at(0, 0), at(5000, 5000), { ratio: 100, viewport });
  assert.deepEqual(wide, at(1000, 10));
  const tall = constrainToAspect(at(0, 0), at(5000, 5000), { ratio: 1 / 100, viewport });
  assert.deepEqual(tall, at(8, 800));
});

test('잘못된 ratio 는 throw', () => {
  assert.throws(() => constrainToAspect(at(0, 0), at(1, 1), { ratio: 0, viewport }));
  assert.throws(() => constrainToAspect(at(0, 0), at(1, 1), { ratio: Number.NaN, viewport }));
});

test('parseAspectInput — 허용 형식과 거부', () => {
  assert.deepEqual(parseAspectInput('3:2'), { w: 3, h: 2 });
  assert.deepEqual(parseAspectInput(' 2.35 : 1 '), { w: 2.35, h: 1 });
  assert.deepEqual(parseAspectInput('4x3'), { w: 4, h: 3 });
  assert.deepEqual(parseAspectInput('21/9'), { w: 21, h: 9 });
  assert.deepEqual(parseAspectInput('100:1'), { w: 100, h: 1 });
  for (const bad of ['', '3', '0:1', '1:0', '-1:2', 'a:b', '101:1', '1:101', '3:2:1']) {
    assert.equal(parseAspectInput(bad), null, bad);
  }
});

test('isAspectChoice — 손상된 저장값 거부', () => {
  assert.ok(isAspectChoice({ mode: 'free', custom: { w: 3, h: 2 } }));
  assert.ok(!isAspectChoice(null));
  assert.ok(!isAspectChoice({ mode: '21:9', custom: { w: 3, h: 2 } }));
  assert.ok(!isAspectChoice({ mode: 'custom', custom: { w: 0, h: 2 } }));
  assert.ok(!isAspectChoice({ mode: 'custom' }));
});

test('aspectRatioOf · formatAspectSize', () => {
  assert.equal(aspectRatioOf({ mode: 'free', custom: { w: 3, h: 2 } }), null);
  assert.equal(aspectRatioOf({ mode: '16:9', custom: { w: 3, h: 2 } }), 16 / 9);
  assert.equal(aspectRatioOf({ mode: 'custom', custom: { w: 3, h: 2 } }), 1.5);
  assert.equal(formatAspectSize({ w: 2.3456, h: 1 }), '2.35:1');
});
