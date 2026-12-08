import { defineDict } from '../../../shared/i18n/language';

/** 스크롤 캡처 컨트롤 바의 사용자 노출 문자열. */
export const scrollCaptureStrings = defineDict({
  ko: {
    hudLabel: '스크롤 캡처',
    hudLabelAuto: '자동 스크롤 캡처',
    choosePrompt: '어느 쪽으로?',
    up: '↑ 위로',
    upTitle: '위로 끝까지 자동 스크롤 — 도중에 눌러 방향을 바꿀 수 있습니다',
    down: '↓ 아래로',
    downTitle: '아래로 끝까지 자동 스크롤 — 도중에 눌러 방향을 바꿀 수 있습니다',
    rec: 'REC',
    stitching: '이어붙이는 중…',
    stitchingCount: (n: number) => `${n}장 합성`,
    progress: (n: number, h: number) => `${n}장 · ${h}px`,
    progressWithGaps: (n: number, h: number, gaps: number) => `${n}장 · ${h}px · 끊김 ${gaps}`,
    howToAuto:
      '고른 방향(↑/↓) 끝까지 자동으로 스크롤하며 찍고, 끝에 닿으면 저절로 이어붙입니다. 도중에 ↑/↓ 를 다시 누르면 방향을 바꿉니다. 자동 스크롤 중에는 커서가 영역 가운데로 계속 옮겨집니다. 중간에 정지(Enter 또는 단축키)를 누르면 거기까지 이어붙입니다.',
    howTo:
      '원하는 만큼 스크롤하세요. 스크롤한 만큼 이어붙입니다. 너무 빠르면 이어붙이지 못한 구간(끊김)이 생기니, 그때는 조금 되돌렸다가 다시 내려 주세요. 다 되면 정지(Enter 또는 단축키).',
    cancelTitle: '취소 (ESC)',
    cancel: '취소',
    cancelWithKey: '취소 ESC',
    pickNotice: '방향을 고르면 자동 스크롤 동안 마우스가 가운데로 고정됩니다',
    autoNotice: '자동 스크롤 중 — 마우스가 영역 가운데로 고정됩니다',
    stopTitle: '정지 (Enter)',
    stop: '정지',
    stopWithKey: (key: string) => `정지 ${key}`,
  },
  en: {
    hudLabel: 'Scrolling capture',
    hudLabelAuto: 'Auto scrolling capture',
    choosePrompt: 'Which way?',
    up: '↑ Up',
    upTitle: 'Auto-scroll up to the end — press anytime to switch direction',
    down: '↓ Down',
    downTitle: 'Auto-scroll down to the end — press anytime to switch direction',
    rec: 'REC',
    stitching: 'Stitching…',
    stitchingCount: (n: number) => `Merging ${n} images`,
    progress: (n: number, h: number) => `${n} shots · ${h}px`,
    progressWithGaps: (n: number, h: number, gaps: number) => `${n} shots · ${h}px · ${gaps} gaps`,
    howToAuto:
      "Scrolls to the end in the direction you picked (↑/↓) and stitches when it gets there. Press ↑/↓ again to switch direction. While auto-scrolling, the pointer keeps returning to the middle of the area. Press Stop (Enter or the shortcut) to stitch what's captured so far.",
    howTo:
      "Scroll as far as you like — everything you scroll past is stitched. Scrolling too fast can leave gaps; if that happens, scroll back a little and continue. Press Stop (Enter or the shortcut) when you're done.",
    cancelTitle: 'Cancel (ESC)',
    cancel: 'Cancel',
    cancelWithKey: 'Cancel ESC',
    pickNotice: 'Auto-scroll locks the pointer to the middle of the area',
    autoNotice: 'Auto-scrolling — the pointer is locked to the middle of the area',
    stopTitle: 'Stop (Enter)',
    stop: 'Stop',
    stopWithKey: (key: string) => `Stop ${key}`,
  },
});
