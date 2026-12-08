import { useRef, useState, type CSSProperties, type JSX } from 'react';
import type Konva from 'konva';
import { useEditorStore } from '../../../editor/lib/store';
import { useEditorImages } from '../../../editor/hook/useEditorImages';
import { useStageScale } from '../../../editor/hook/useStageZoom';
import { useEditorDrag } from '../../../editor/hook/useEditorDrag';
import { useStageWrapFocus } from '../../../editor/hook/useStageWrapFocus';
import { useContextMenu } from '../../../editor/hook/useContextMenu';
import { StageView } from '../../../editor/component/Editor/StageView';
import { ContextMenu } from '../../../editor/component/Editor/ContextMenu';
import { useAnnotateLayout } from '../../hook/useAnnotateLayout';
import { useAnnotateActions } from '../../hook/useAnnotateActions';
import { useAnnotateKeyboard } from '../../hook/useAnnotateKeyboard';
import { AnnotateToolbar } from './AnnotateToolbar';

export default function AnnotateOverlay(): JSX.Element | null {
  const layout = useAnnotateLayout();
  const stageRef = useRef<Konva.Stage>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stageWrap, setStageWrap] = useState<HTMLDivElement | null>(null);
  const [contextMenu, setContextMenu] = useContextMenu();
  const imageWidth = useEditorStore((s) => s.imageWidth);
  const imageHeight = useEditorStore((s) => s.imageHeight);
  const { bgImage, stageScale: fitScale } = useEditorImages(containerRef);
  const stageScale = useStageScale(fitScale);
  const ready = bgImage !== null && imageWidth > 0 && imageHeight > 0;
  useEditorDrag(stageRef, ready);
  useStageWrapFocus(stageWrap, bgImage);
  const actions = useAnnotateActions(stageRef, bgImage);
  useAnnotateKeyboard(actions);

  if (!layout) return null;
  const imageBox: CSSProperties = {
    left: layout.image.x,
    top: layout.image.y,
    width: layout.image.w,
    height: layout.image.h,
  };
  return (
    <div className="annotate">
      <div className="annotate__image" ref={containerRef} style={imageBox}>
        {bgImage && ready ? (
          <StageView
            stageRef={stageRef}
            transformerRef={transformerRef}
            bgImage={bgImage}
            stageScale={stageScale}
            stageWrap={stageWrap}
            setStageWrap={setStageWrap}
            onShapeContextMenu={setContextMenu}
          />
        ) : null}
      </div>
      <AnnotateToolbar position={layout.toolbar} actions={actions} />
      {contextMenu !== null && (
        <ContextMenu menu={contextMenu} onClose={(): void => setContextMenu(null)} />
      )}
    </div>
  );
}
