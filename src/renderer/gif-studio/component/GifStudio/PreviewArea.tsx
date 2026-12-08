import { useState, type JSX, type RefObject } from 'react';
import type { GifStudioMedia } from '../../../../main/gif-studio/types';
import type { ContextMenuState } from '../../../editor/hook/useContextMenu';
import { useFitScale } from '../../hook/useFitScale';
import type { RegionCrop } from '../../hook/useRegionCrop';
import { CropBar } from './CropBar';
import { CropOverlay, CropPreview } from './CropOverlay';
import { FrameEditor } from './FrameEditor';
import { PlaybackOverlay } from './PlaybackOverlay';

type Props = {
  videoRef: RefObject<HTMLVideoElement | null>;
  media: GifStudioMedia;
  videoUrl: string;
  playing: boolean;
  onEnded: () => void;
  menu: {
    contextMenu: ContextMenuState | null;
    setContextMenu: (menu: ContextMenuState | null) => void;
  };
  crop: RegionCrop;
};

export function PreviewArea({
  videoRef,
  media,
  videoUrl,
  playing,
  onEnded,
  menu,
  crop,
}: Props): JSX.Element {
  const [previewBox, setPreviewBox] = useState<HTMLDivElement | null>(null);
  const scale = useFitScale(previewBox, media.width, media.height);
  const cropping = crop.draft !== null;
  const showVideo = playing || cropping;
  const ready = showVideo && scale > 0;
  const editingRegion = ready ? crop.draft : null;
  const appliedRegion = ready && !cropping ? crop.crop : null;
  const bounds = { width: media.width, height: media.height };

  return (
    <div className="preview" ref={setPreviewBox}>
      <div
        className={`preview__frame${showVideo ? '' : ' preview__frame--hidden'}`}
        style={{ width: media.width * scale, height: media.height * scale }}
      >
        <video
          ref={videoRef}
          className="preview__video"
          src={videoUrl}
          muted
          playsInline
          onEnded={onEnded}
        />
        {ready ? <PlaybackOverlay scale={scale} width={media.width} height={media.height} /> : null}
        {editingRegion === null ? null : (
          <CropOverlay
            region={editingRegion}
            bounds={bounds}
            scale={scale}
            onChange={crop.setDraft}
          />
        )}
        {appliedRegion === null ? null : (
          <CropPreview region={appliedRegion} bounds={bounds} scale={scale} />
        )}
      </div>
      {showVideo ? null : (
        <FrameEditor contextMenu={menu.contextMenu} setContextMenu={menu.setContextMenu} />
      )}
      <CropBar crop={crop} />
    </div>
  );
}
