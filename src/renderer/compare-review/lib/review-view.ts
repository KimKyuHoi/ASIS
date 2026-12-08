import type {
  ReviewKeyCommand,
  ReviewView,
  ReviewViewAction,
  Side,
} from '../types/review';

export const INITIAL_VIEW: ReviewView = { mode: 'side', shown: 'after', diff: true };

function other(side: Side): Side {
  return side === 'before' ? 'after' : 'before';
}

export function reviewViewReducer(state: ReviewView, action: ReviewViewAction): ReviewView {
  switch (action.type) {
    case 'setMode':
      return state.mode === action.mode ? state : { ...state, mode: action.mode };
    case 'flip':
      return { ...state, mode: 'flip', shown: other(state.shown) };
    case 'toggleDiff':
      return { ...state, diff: !state.diff };
    case 'setDiff':
      return state.diff === action.diff ? state : { ...state, diff: action.diff };
    default: {
      const _exhaustive: never = action;
      throw new Error(`reviewViewReducer: 알 수 없는 동작 ${String(_exhaustive)}`);
    }
  }
}

export type KeyInput = {
  code: string;
  key: string;
  repeat: boolean;
  modified: boolean;
};

export function keyCommandOf(input: KeyInput): ReviewKeyCommand | null {
  if (input.modified) return null;
  if (input.key === 'Escape') return 'close';
  if (input.repeat) return null;
  if (input.code === 'Space') return 'flip';
  if (input.code === 'KeyD') return 'toggleDiff';
  return null;
}

export function showsDiffOn(view: ReviewView, side: Side): boolean {
  if (!view.diff) return false;
  return view.mode === 'flip' || side === 'after';
}
