/**
 * 에디터 캔버스 크기 상한 — renderer(줌 상한)·main(에디터에 넣을 크기 판단)·이미지 스튜디오가 같은 값을 본다.
 *
 * MAX_STAGE_PX: 줌 시 Stage 캔버스 한 변의 상한 (CSS px). 대형 캡처를 최대 배율로 확대하면
 * 캔버스 메모리가 수백 MB 로 튀는 것을 막는다. Retina(2x)에서는 디바이스 픽셀이 이 값의
 * 2배가 되므로 Chromium canvas 한계(MAX_CANVAS_PX)의 절반 이하로 잡는다.
 * 논리 크기의 긴 변이 이 값보다 크면 에디터에서 100% 로 볼 수 없다(최대 배율이 1 미만) —
 * 화면에 맞춰 축소해 보여 줄 뿐 export 해상도에는 영향이 없다.
 */
export const MAX_STAGE_PX = 4096;

/**
 * export 는 원본 물리 픽셀 크기의 캔버스 한 장으로 만든다. Chromium 캔버스 한도(한 변 32767px,
 * 면적 약 2.7억 px)에 여유를 둔 값 — 한 변 · 면적이 이 값을 넘으면 복사·저장이 실패할 수 있다.
 */
export const MAX_CANVAS_PX = 16384;
export const MAX_CANVAS_AREA_PX = 100_000_000;

/**
 * 이 이미지(물리 픽셀)를 에디터가 원본 해상도로 export 할 수 있게 하려면 몇 배로 줄여야 하는가.
 * 1 = 그대로 들어간다. 1 미만 = 한 변 MAX_CANVAS_PX · 면적 MAX_CANVAS_AREA_PX 안쪽이 되는 배율.
 */
export function editorFitScale(physW: number, physH: number): number {
  const bySide = MAX_CANVAS_PX / Math.max(physW, physH);
  const byArea = Math.sqrt(MAX_CANVAS_AREA_PX / (physW * physH));
  return Math.min(1, bySide, byArea);
}
