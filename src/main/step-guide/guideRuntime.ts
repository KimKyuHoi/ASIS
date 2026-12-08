import { GUIDE_ANNOT_GEOM_JS } from './guideAnnotGeom';
import { GUIDE_RUNTIME_ANNOT_JS } from './guideRuntimeAnnot';
import { GUIDE_RUNTIME_CORE_JS } from './guideRuntimeCore';
import { GUIDE_RUNTIME_GESTURE_JS } from './guideRuntimeGesture';
import { GUIDE_RUNTIME_STEPS_JS } from './guideRuntimeSteps';

/**
 * 내보낸 가이드 HTML 안에서 도는 편집 런타임 — 문자열로 인라인 삽입된다.
 *
 * 왜 문자열인가: main 번들(tsconfig.node, DOM lib 없음)에서 브라우저 코드를 타입 체크할
 * 방법이 없고, 산출물은 외부 스크립트 없이 파일 하나로 열려야 한다. 대신 문법을 ES5 에 가깝게
 * 제한하고, 실제 브라우저·Electron 창에서 동작을 확인한다.
 *
 * 조각들(파일 하나 300줄 상한 때문에 나눔)은 *한 IIFE 안에 순서대로* 이어 붙는다 — 서로의
 * 함수·변수를 그대로 부른다. 순서가 곧 초기화 순서다:
 *   1. PRELUDE(여기): ui 문구·body·단계 목록·dirty·되돌리기 스택.
 *   2. annotGeom(guideAnnotGeom): 주석 좌표·도형 spec — DOM 무관 순수 함수(Node 테스트 대상).
 *   3. steps(guideRuntimeSteps): 단계 순서 바꾸기·삭제·되돌리기 토스트.
 *   4. annot + gesture(guideRuntimeAnnot·Gesture): 이미지 위 주석 그리기·선택.
 *   5. core(guideRuntimeCore): 편집/보기 전환, 저장 직렬화, 전역 키·클릭 배선, 부팅.
 *
 * 이 런타임은 *받은 사람의 브라우저* 용이다 — ASIS 안의 편집은 React 편집 창이 맡는다.
 * UI 문구는 #asis-guide-ui JSON 에서 읽는다(guideCopy 와 같은 언어).
 */
const PRELUDE_JS = String.raw`
  var ui = JSON.parse(document.getElementById('asis-guide-ui').textContent);
  var body = document.body;
  var stepsRoot = document.querySelector('.steps');
  if (!stepsRoot) throw new Error('asis-guide: .steps 가 없음');
  var state = { dirty: false, undo: [] };

  function markDirty() { state.dirty = true; }

  /** 되돌릴 수 있는 편집 하나를 기록한다 — 모든 문서 변경이 여기를 거쳐 dirty 가 켜진다. */
  function pushUndo(fn) {
    state.undo.push(fn);
    if (state.undo.length > 200) state.undo.shift();
    markDirty();
  }

  function undoLast() {
    var fn = state.undo.pop();
    if (!fn) return;
    fn();
    // 되돌린 결과도 저장본과 다를 수 있다 — 저장 여부는 다시 묻는다.
    markDirty();
  }
`;

export const GUIDE_RUNTIME_JS = [
  '\n(function () {\n  \'use strict\';',
  PRELUDE_JS,
  GUIDE_ANNOT_GEOM_JS,
  GUIDE_RUNTIME_STEPS_JS,
  GUIDE_RUNTIME_ANNOT_JS,
  GUIDE_RUNTIME_GESTURE_JS,
  GUIDE_RUNTIME_CORE_JS,
  '})();\n',
].join('\n');
