import { defineDict, getLanguage } from '../../shared/i18n/language';

/**
 * 스크롤 캡처 main 쪽 사용자 노출 문구(알림으로 나가는 에러). 이 기능에서만 쓰여서
 * i18n/strings.ts 대신 기능 폴더에 둔다 — tMain() 과 같은 언어 store 를 읽는다.
 * 개발자용 원문(stderr·크기 값 등) 은 UserFacingError 의 detail 로 넘겨 로그에만 남긴다.
 */
const scrollCaptureMainStrings = defineDict({
  ko: {
    captureFailed: '화면을 캡처하지 못했습니다. 화면 기록 권한을 확인해 주세요.',
    noFrames: '캡처된 화면이 없습니다. 다시 시도해 주세요.',
    frameSizeChanged: '캡처 중 영역 크기가 바뀌어 이어붙일 수 없습니다. 디스플레이 설정을 바꾸지 말고 다시 시도해 주세요.',
    stitchFailed: '캡처한 화면을 이어붙이지 못했습니다.',
    downscaleFailed: '결과가 너무 길어 에디터에 맞게 줄이려 했지만 실패했습니다.',
    /** 에디터 복사·저장 한도(한 변 16384px)를 넘어 줄였을 때. w×h = 원래 물리 픽셀. */
    downscaledNotice: (w: number, h: number) =>
      `결과(${w}×${h}px)가 에디터에서 복사·저장할 수 있는 크기보다 커서 줄여서 열었습니다.`,
    /** stopKey = 스크롤 캡처 단축키 표기(⌘⇧J), '' = 해제됨. */
    autoNotice: (stopKey: string) =>
      stopKey === ''
        ? '자동 스크롤 중에는 마우스가 영역 가운데로 계속 옮겨집니다. 끝에 닿으면 자동으로 이어붙입니다. 중간에 멈추려면 스크롤이 잠깐 멈춘 사이 알약의 정지를 누르세요(ESC 는 취소).'
        : `자동 스크롤 중에는 마우스가 영역 가운데로 계속 옮겨집니다. 끝에 닿으면 자동으로 이어붙이고, 중간에 멈추려면 ${stopKey} 를 누르세요(ESC 는 취소).`,
    gapsNotice: (n: number) =>
      `${n}곳을 이어붙이지 못했습니다 — 너무 빨리 스크롤했거나 영역이 가려졌을 수 있습니다. 그 부분은 빈틈·중복이 있을 수 있어요.`,
  },
  en: {
    captureFailed: "Couldn't capture the screen. Check the Screen Recording permission.",
    noFrames: 'Nothing was captured. Please try again.',
    frameSizeChanged: "The capture area changed size, so the shots can't be stitched. Try again without changing display settings.",
    stitchFailed: "Couldn't stitch the captured shots together.",
    downscaleFailed: "The result was too long for the editor and couldn't be scaled down.",
    downscaledNotice: (w: number, h: number) =>
      `The result (${w}×${h}px) was larger than the editor can copy or save, so it was scaled down.`,
    autoNotice: (stopKey: string) =>
      stopKey === ''
        ? 'While auto-scrolling, the pointer keeps returning to the middle of the area. It stitches automatically at the end. To stop early, click Stop on the bar while scrolling pauses (ESC cancels).'
        : `While auto-scrolling, the pointer keeps returning to the middle of the area. It stitches automatically at the end — press ${stopKey} to stop early (ESC cancels).`,
    gapsNotice: (n: number) =>
      `Couldn't stitch ${n} ${n === 1 ? 'spot' : 'spots'} — you may have scrolled too fast or the area was covered. Those parts may have gaps or repeats.`,
  },
});

export function tScroll(): (typeof scrollCaptureMainStrings)['ko'] {
  return scrollCaptureMainStrings[getLanguage()];
}
