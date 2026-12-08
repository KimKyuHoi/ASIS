import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as vm from 'node:vm';
import { GUIDE_ANNOT_GEOM_JS } from '../src/main/step-guide/guideAnnotGeom.ts';
import { escapeHtml, jsonForScript, safeImageDataUrl } from '../src/main/step-guide/guideEscape.ts';
import { GUIDE_RUNTIME_ANNOT_JS } from '../src/main/step-guide/guideRuntimeAnnot.ts';
import { GUIDE_RUNTIME_CORE_JS } from '../src/main/step-guide/guideRuntimeCore.ts';
import { GUIDE_RUNTIME_GESTURE_JS } from '../src/main/step-guide/guideRuntimeGesture.ts';
import { GUIDE_RUNTIME_STEPS_JS } from '../src/main/step-guide/guideRuntimeSteps.ts';

type Pt = { x: number; y: number };
type Part = { tag: string; attrs: Record<string, string | number>; text?: string };
type Shape = {
  type: string;
  color: string;
  sw: number;
  a: Pt;
  b?: Pt;
  points?: Pt[];
  text?: string;
  fs?: number;
};
type Geom = {
  strokeWidth: (w: number, h: number) => number;
  fontSize: (w: number, h: number) => number;
  toImagePoint: (
    cx: number,
    cy: number,
    box: { left: number; top: number; width: number; height: number },
    size: { w: number; h: number },
  ) => Pt;
  isTooSmall: (s: Shape) => boolean;
  penPath: (points: Pt[]) => string;
  haloFor: (color: string) => string;
  spec: (s: Shape) => Part[];
  hitSpec: (s: Shape) => Part[];
};

const geom = vm.runInThisContext(`(function () {${GUIDE_ANNOT_GEOM_JS}\nreturn annotGeom; })()`) as Geom;

test('escapeHtml: 태그·따옴표·앰퍼샌드를 모두 엔티티로', () => {
  assert.equal(
    escapeHtml(`<img src=x onerror="a('b')">&`),
    '&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;',
  );
});

test('jsonForScript: </script> 로 스크립트 블록을 닫지 못하고 값은 그대로', () => {
  const value = { t: '</script><script>alert(1)</script><!--' };
  const out = jsonForScript(value);
  assert.ok(!out.includes('<'));
  assert.deepEqual(JSON.parse(out), value);
});

test('safeImageDataUrl: 이미지 base64 data URL 만 통과', () => {
  assert.equal(safeImageDataUrl('data:image/png;base64,iVBO+/='), 'data:image/png;base64,iVBO+/=');
  assert.throws(() => safeImageDataUrl('data:image/png;base64,x" onerror="alert(1)'));
  assert.throws(() => safeImageDataUrl(['javascript', 'alert(1)'].join(':')));
});

test('런타임 조각을 이어 붙인 전체 스크립트가 문법적으로 유효하고 </script 가 없다', () => {
  const js = [
    '(function () {',
    'var ui = {}, body = null, stepsRoot = null, state = {};',
    'function pushUndo() {} function undoLast() {} function markDirty() {}',
    GUIDE_ANNOT_GEOM_JS,
    GUIDE_RUNTIME_STEPS_JS,
    GUIDE_RUNTIME_ANNOT_JS,
    GUIDE_RUNTIME_GESTURE_JS,
    GUIDE_RUNTIME_CORE_JS,
    '})();',
  ].join('\n');
  assert.doesNotThrow(() => new vm.Script(js));
  assert.ok(!/<\/script/i.test(js));
  assert.ok(!js.includes('<!--'));
});

test('toImagePoint: 화면 좌표를 이미지 픽셀로 바꾸고 경계 밖은 자른다', () => {
  const box = { left: 100, top: 50, width: 400, height: 200 };
  const size = { w: 2000, h: 1000 };
  assert.deepEqual(geom.toImagePoint(300, 150, box, size), { x: 1000, y: 500 });
  assert.deepEqual(geom.toImagePoint(0, 9999, box, size), { x: 0, y: 1000 });
  assert.throws(() => geom.toImagePoint(1, 1, { ...box, width: 0 }, size));
});

test('strokeWidth·fontSize: 작은 이미지에서도 최솟값 보장', () => {
  assert.equal(geom.strokeWidth(100, 100), 3);
  assert.equal(geom.strokeWidth(3000, 2000), 12);
  assert.equal(geom.fontSize(100, 100), 16);
});

test('isTooSmall: 끌지 않은 사각형·화살표는 버리고 펜 점은 남긴다', () => {
  const base = { color: '#ff383c', sw: 4, a: { x: 10, y: 10 } };
  assert.equal(geom.isTooSmall({ ...base, type: 'rect', b: { x: 12, y: 11 } }), true);
  assert.equal(geom.isTooSmall({ ...base, type: 'arrow', b: { x: 60, y: 10 } }), false);
  assert.equal(geom.isTooSmall({ ...base, type: 'pen', points: [{ x: 10, y: 10 }] }), false);
});

test('spec: 사각형은 뒤집어 끌어도 양수 크기', () => {
  const [rect] = geom.spec({
    type: 'rect', color: '#0088ff', sw: 4, a: { x: 50, y: 40 }, b: { x: 10, y: 20 },
  });
  assert.equal(rect.tag, 'rect');
  assert.deepEqual(
    [rect.attrs.x, rect.attrs.y, rect.attrs.width, rect.attrs.height],
    [10, 20, 40, 20],
  );
  assert.equal(rect.attrs.stroke, '#0088ff');
});

test('spec: 화살표 = 몸통 + 끝이 b 에 닿는 촉', () => {
  const parts = geom.spec({
    type: 'arrow', color: '#ff383c', sw: 4, a: { x: 0, y: 0 }, b: { x: 100, y: 0 },
  });
  assert.deepEqual(parts.map((p) => p.tag), ['line', 'polygon']);
  assert.ok(String(parts[1].attrs.points).startsWith('100,0 '));
  assert.ok(Number(parts[0].attrs.x2) < 100);
});

test('spec: 텍스트는 text 필드로만 — 마크업을 속성에 섞지 않는다', () => {
  const evil = '<script>alert(1)</script>';
  const [t] = geom.spec({
    type: 'text', color: '#ffcc00', sw: 0, a: { x: 5, y: 5 }, text: evil, fs: 20,
  });
  assert.equal(t.tag, 'text');
  assert.equal(t.text, evil);
  assert.ok(!Object.values(t.attrs).some((v) => String(v).includes('<')));
  assert.equal(geom.hitSpec({ type: 'text', color: '#ffcc00', sw: 0, a: { x: 0, y: 0 } }).length, 0);
});

test('penPath: 점 하나도 보이는 경로, 빈 궤적은 오류', () => {
  assert.equal(geom.penPath([{ x: 1, y: 2 }]), 'M1 2 l0.01 0');
  assert.equal(geom.penPath([{ x: 1, y: 2 }, { x: 3.04, y: 4 }]), 'M1 2 L3 4');
  assert.throws(() => geom.penPath([]));
});

test('haloFor: 밝은 색은 어두운 테두리, 잘못된 색은 오류', () => {
  assert.match(geom.haloFor('#ffcc00'), /^rgba\(0,0,0/);
  assert.match(geom.haloFor('#1d1d1f'), /^rgba\(255,255,255/);
  assert.throws(() => geom.haloFor('red'));
});

test('hitSpec: 보이는 도형과 같은 모양의 굵은 투명 선', () => {
  const shape = { type: 'pen', color: '#34c759', sw: 4, a: { x: 0, y: 0 }, points: [{ x: 0, y: 0 }] };
  const [hit] = geom.hitSpec(shape);
  assert.equal(hit.attrs.stroke, 'transparent');
  assert.equal(hit.attrs['stroke-width'], 16);
  assert.equal(hit.attrs.class, 'annot__hit');
});
