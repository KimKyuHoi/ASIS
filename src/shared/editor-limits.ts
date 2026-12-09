/**
 * 에디터 캔버스 크기 상한 — renderer(줌 상한)와 main(에디터로 열지 판단)이 같은 값을 본다.
 *
 * MAX_STAGE_PX: 줌 시 Stage 캔버스 한 변의 상한 (CSS px). 대형 캡처를 최대 배율로 확대하면
 * 캔버스 메모리가 수백 MB 로 튀는 것을 막는다. Retina(2x)에서는 디바이스 픽셀이 이 값의
 * 2배가 되므로 Chromium canvas 한계(MAX_CANVAS_PX)의 절반 이하로 잡는다.
 * 논리 크기의 긴 변이 이 값보다 크면 에디터에서 100% 로 볼 수 없다(최대 배율이 1 미만).
 */
export const MAX_STAGE_PX = 4096;

/** export 는 원본 물리 픽셀 크기의 캔버스 한 장으로 만든다 — 한 변이 이 값을 넘으면 실패할 수 있다. */
export const MAX_CANVAS_PX = 16384;

/**
 * 이 이미지를 에디터에서 100% 로 보고, 원본 해상도로 복사·저장할 수 있는가.
 * physW/physH = 물리 픽셀, scaleFactor = 논리 크기 환산 배율(editorSource.toLoaded 와 같은 규칙).
 */
export function fitsEditorCanvas(physW: number, physH: number, scaleFactor: number): boolean {
  const longest = Math.max(physW, physH);
  return longest <= MAX_CANVAS_PX && longest / scaleFactor <= MAX_STAGE_PX;
}
