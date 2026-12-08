import type { EditorTool } from '../../../shared/editor-hotkeys';

export const ANNOTATE_TOOLS = [
  'select', 'rect', 'arrow', 'pen', 'text', 'mosaic', 'blur',
] as const satisfies readonly EditorTool[];

export type AnnotateTool = (typeof ANNOTATE_TOOLS)[number];

export function isAnnotateTool(tool: EditorTool): tool is AnnotateTool {
  return (ANNOTATE_TOOLS as readonly EditorTool[]).includes(tool);
}

export type KeyInput = {
  key: string;
  code: string;
  meta: boolean;
  shift: boolean;
  alt: boolean;
};

export type KeyCommand =
  | 'escape' | 'copy' | 'save' | 'undo' | 'redo' | 'delete' |
  { kind: 'tool-key'; code: string };

export function commandForKey(input: KeyInput, hasSelection: boolean): KeyCommand | null {
  if (input.key === 'Escape') return 'escape';
  if (input.meta) return metaCommand(input);
  if (input.alt) return null;
  if (input.key === 'Enter') return 'copy';
  if ((input.key === 'Delete' || input.key === 'Backspace') && hasSelection) return 'delete';
  if (!input.shift) return { kind: 'tool-key', code: input.code };
  return null;
}

function metaCommand(input: KeyInput): KeyCommand | null {
  if (input.code === 'KeyC') return 'copy';
  if (input.code === 'KeyS') return 'save';
  if (input.code === 'KeyZ') return input.shift ? 'redo' : 'undo';
  return null;
}
