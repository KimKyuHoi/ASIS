export type ViewMode = 'side' | 'flip';

export type Side = 'before' | 'after';

export type ReviewView = {
  mode: ViewMode;
  shown: Side;
  diff: boolean;
};

export type ReviewViewAction =
  | { type: 'setMode'; mode: ViewMode } |
  { type: 'flip' } |
  { type: 'toggleDiff' } |
  { type: 'setDiff'; diff: boolean };

export type ReviewKeyCommand = 'flip' | 'toggleDiff' | 'close';
