import { useState, type JSX } from 'react';
import { RecordingHud } from '../../design-system/component';
import { useLanguage } from '../../../shared/i18n/use-language';
import { useScrollCaptureSession } from '../hook/useScrollCaptureSession';
import { DirectionPicker } from './DirectionPicker';
import { scrollCaptureStrings } from '../lib/strings';

type Mode = 'auto' | 'manual';

/** main 이 쿼리스트링으로 넘긴 캡처 모드 — 창 수명 동안 고정이라 모듈 스코프에서 한 번 읽는다. */
function readMode(): Mode {
  const mode = new URLSearchParams(window.location.search).get('mode');
  if (mode !== 'auto' && mode !== 'manual') {
    throw new Error(`scroll-capture: 알 수 없는 mode 쿼리 (${String(mode)})`);
  }
  return mode;
}
const MODE = readMode();
/** 정지 단축키 표기(⌘⇧J) — main 이 쿼리로 넘긴다. '' = 해제됨. 창 수명 동안 고정. */
function readStopKey(): string {
  const key = new URLSearchParams(window.location.search).get('stopKey');
  if (key === null) throw new Error('scroll-capture: stopKey 쿼리 누락');
  return key;
}
const STOP_KEY = readStopKey();

type Strings = (typeof scrollCaptureStrings)['ko'];

/**
 * 자동 스크롤 중엔 마우스가 가운데로 끌려가 정지 버튼을 누르기 어렵다 — 단축키를 정지 버튼 라벨에
 * 넣어 늘 보이게 한다. 보조 정보(detail) 는 폭이 모자라면 말줄임으로 잘려 거기 두면 안 보였다.
 */
function stopLabelOf(t: Strings): string {
  return MODE === 'auto' && STOP_KEY !== '' ? t.stopWithKey(STOP_KEY) : t.stop;
}

function progressTextOf(t: Strings, p: { frames: number; height: number; gaps: number }): string {
  return p.gaps > 0
    ? t.progressWithGaps(p.frames, p.height, p.gaps)
    : t.progress(p.frames, p.height);
}

/** auto 모드의 ↑/↓ — 캡처 중에도 눌러 방향을 바꾼다. manual 은 없음. */
type HudAction = { label: string; title: string; onClick: () => void };

function directionActionsOf(t: Strings): HudAction[] | undefined {
  if (MODE !== 'auto') return undefined;
  return [
    { label: '↑', title: t.upTitle, onClick: (): void => window.scrollCapture.chooseDirection('up') },
    { label: '↓', title: t.downTitle, onClick: (): void => window.scrollCapture.chooseDirection('down') },
  ];
}

/** 알약 아래 안내 줄 — 알림은 꺼져 있을 수 있어 화면에 늘 보인다. */
function Notice({ text }: { text: string }): JSX.Element {
  return <p className="scroll-capture-notice">{text}</p>;
}

/**
 * 스크롤 캡처 컨트롤 윈도우 — GIF·화면 녹화와 같은 녹화 알약(design-system RecordingHud).
 *
 * 상태
 *   - choose(auto 만): 화살표(↑/↓) 로 자동 스크롤 방향을 고른다. 고르기 전에도 캡처는 돌고 있어
 *     직접 스크롤해도 된다.
 *   - capturing: REC + mm:ss + "N장 · 높이 Hpx"(끊긴 구간이 생기면 경고) + 정지/취소.
 *     auto(손쉬운 사용 권한 있음) 는 main 이 끝까지 스크롤하고(마우스를 움직여도 계속), 알약의
 *     ↑/↓ 로 언제든 방향을 바꾼다. manual(권한 없음) 은 사용자가 스크롤하는
 *     만큼 찍는다. 툴팁에 모드별 사용법과 정지 방법.
 *   - stitching: 정지 후 프레임들을 세로로 이어붙이는 동안(스피너). 끝나면 main 이
 *     저장 다이얼로그를 처리하고 윈도우를 닫는다.
 */
export default function ScrollCapture(): JSX.Element {
  const t = scrollCaptureStrings[useLanguage()];
  const { phase, seconds, progress, stop, cancel } = useScrollCaptureSession();
  const stitching = phase === 'stitching';
  const howTo = MODE === 'auto' ? t.howToAuto : t.howTo;
  // auto 는 방향을 고를 때까지 선택 알약을 보인다(창 수명 동안 한 번).
  const [chosen, setChosen] = useState(MODE !== 'auto');
  const stopAction = { label: stopLabelOf(t), title: t.stopTitle, onClick: stop };
  // ESC 는 전역 취소 — 마우스 없이도 끝낼 수 있게 라벨에 적는다.
  const cancelAction = { label: t.cancelWithKey, title: t.cancelTitle, onClick: cancel };

  if (!chosen && !stitching) {
    return (
      <>
        <DirectionPicker
          label={t.hudLabelAuto}
          prompt={t.choosePrompt}
          up={{ label: t.up, title: t.upTitle }}
          down={{ label: t.down, title: t.downTitle }}
          cancel={cancelAction}
          stop={stopAction}
          onChoose={(direction): void => {
            setChosen(true);
            window.scrollCapture.chooseDirection(direction);
          }}
        />
        <Notice text={t.pickNotice} />
      </>
    );
  }
  // 자동 스크롤 중엔 매 단계 커서를 영역 가운데로 옮긴다 — 그동안 알약 아래에 늘 보인다.
  const showNotice = MODE === 'auto' && !stitching;
  return (
    <>
      <RecordingHud
        label={MODE === 'auto' ? t.hudLabelAuto : t.hudLabel}
        badge={t.rec}
        seconds={seconds}
        detail={stitching ? t.stitchingCount(progress.frames) : progressTextOf(t, progress)}
        detailTitle={stitching ? undefined : howTo}
        busyMessage={stitching ? t.stitching : undefined}
        extraActions={directionActionsOf(t)}
        cancel={cancelAction}
        stop={stopAction}
      />
      {showNotice ? <Notice text={t.autoNotice} /> : null}
    </>
  );
}
