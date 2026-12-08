import { useRef, useState, type JSX } from 'react';
import type { GifStudioMedia } from '../../../../main/gif-studio/types';
import { useAnnotationKeyboard } from '../../hook/useAnnotationKeyboard';
import { useCloseFlow } from '../../hook/useCloseFlow';
import { useCropKeyboard } from '../../hook/useCropKeyboard';
import { useFrameBackground } from '../../hook/useFrameBackground';
import { useFrameNav } from '../../hook/useFrameNav';
import { useFrames } from '../../hook/useFrames';
import { useGifExport } from '../../hook/useGifExport';
import { usePlayback } from '../../hook/usePlayback';
import { useFrameGridSync } from '../../hook/useFrameGridSync';
import { useRegionCrop } from '../../hook/useRegionCrop';
import { useTrim } from '../../hook/useTrim';
import {
  defaultSettings,
  estimateBytes,
  outputDuration,
  outputSizeFor,
  toExportOptions,
} from '../../lib/export-settings';
import { commitEditor } from '../../lib/frame-docs';
import { sourceSize } from '../../lib/region-crop';
import { ActionBar } from './ActionBar';
import { BusyOverlay, NoticeToast } from './ExportStatus';
import { ExportPanel } from './ExportPanel';
import { FrameActions } from './FrameActions';
import { FrameBar } from './FrameBar';
import { GifToolbar } from './GifToolbar';
import { PreviewArea } from './PreviewArea';
import { Transport } from './Transport';

/**
 * 미디어 하나를 편집하는 작업 공간 — 상위가 미디어마다 key 를 바꿔 마운트하므로
 * 트림·영역 자르기·출력 설정 state 는 미디어가 바뀌면 자동으로 초기화된다.
 * 미리보기(프레임 편집·재생·자르기 모드)는 PreviewArea 가 그린다.
 */
export function Workspace({
  media,
  videoUrl,
  filmstripUrl,
}: {
  media: GifStudioMedia;
  videoUrl: string;
  filmstripUrl: string;
}): JSX.Element {
  const videoRef = useRef<HTMLVideoElement>(null);
  const trim = useTrim(media.duration);
  const { start, end } = trim;
  const [settings, setSettings] = useState(() => defaultSettings(media));
  const crop = useRegionCrop(media, (prev, next) => {
    setSettings((s) => ({ ...s, ...outputSizeFor(s, prev, next) }));
  });
  const cropping = crop.draft !== null;
  const playback = usePlayback(videoRef, { start, end, speed: settings.speed });
  const nav = useFrameNav(playback);
  const frames = useFrames();
  const exporter = useGifExport(videoRef, media.path);
  const closing = useCloseFlow();
  useAnnotationKeyboard({
    ...nav,
    playing: nav.playing || cropping,
    busy: exporter.busy !== null,
    escape: cropping ? crop.cancel : closing.escape,
  });
  useCropKeyboard(cropping, crop.apply);
  useFrameBackground(videoRef, frames, nav.playing);

  useFrameGridSync({ start, end }, settings.fps, settings.speed);

  const startCrop = (): void => {
    if (nav.playing) nav.togglePlay();
    commitEditor();
    crop.start();
  };

  return (
    <div className="workspace">
      <GifToolbar disabled={nav.playing || cropping} />
      <PreviewArea
        videoRef={videoRef}
        media={media}
        videoUrl={videoUrl}
        playing={nav.playing}
        onEnded={playback.onEnded}
        menu={closing}
        crop={crop}
      />
      <Transport
        nav={nav}
        filmstripUrl={filmstripUrl}
        duration={media.duration}
        trim={trim}
      />
      <FrameBar nav={nav} />
      <FrameActions nav={nav} />
      <ExportPanel
        source={sourceSize(media, crop.crop)}
        settings={settings}
        onChange={setSettings}
        crop={{ state: crop, onStart: startCrop }}
      />
      <ActionBar
        estimatedBytes={estimateBytes(start, end, settings)}
        duration={outputDuration(start, end, settings)}
        busy={exporter.busy !== null || cropping}
        onClose={closing.requestClose}
        onExport={(target): void => {
          // 블러·모자이크 배경을 video 로 떠야 하므로 재생을 멈추고 굽는다.
          if (nav.playing) nav.togglePlay();
          exporter.run(target, toExportOptions({ start, end }, settings, crop.crop));
        }}
      />
      <Overlays exporter={exporter} />
    </div>
  );
}

/** 창 위에 뜨는 것 — 결과 알림, 내보내기 진행 모달. */
function Overlays({ exporter }: { exporter: ReturnType<typeof useGifExport> }): JSX.Element {
  return (
    <>
      {exporter.notice ? (
        <NoticeToast notice={exporter.notice} onChange={exporter.setNotice} />
      ) : null}
      {exporter.busy === null ? null : (
        <BusyOverlay busy={exporter.busy} onCancel={exporter.cancel} />
      )}
    </>
  );
}
