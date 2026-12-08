import type { Dispatch, JSX } from 'react';
import { Badge, Button, KeyCap, SegmentedControl, Toggle } from '../../../design-system/component';
import { useLanguage } from '../../../../shared/i18n/use-language';
import { compareReviewStrings } from '../../lib/strings';
import type { ReviewView, ReviewViewAction, ViewMode } from '../../types/review';

type ReviewToolbarProps = {
  view: ReviewView;
  dispatch: Dispatch<ReviewViewAction>;
  changes: number | null;
};

function ChangesBadge({ changes }: { changes: number | null }): JSX.Element | null {
  const t = compareReviewStrings[useLanguage()];
  if (changes === null) return null;
  if (changes === 0) return <Badge tone="success">{t.noChanges}</Badge>;
  return <Badge tone="warning">{t.changes(changes)}</Badge>;
}

export function ReviewToolbar({ view, dispatch, changes }: ReviewToolbarProps): JSX.Element {
  const t = compareReviewStrings[useLanguage()];
  const modes = [
    { value: 'side', label: t.sideBySide },
    { value: 'flip', label: t.flip },
  ] as const;
  return (
    <header className="review__toolbar">
      <div className="review__heading">
        <h1 className="review__title">{t.title}</h1>
        <ChangesBadge changes={changes} />
      </div>
      <div className="review__controls">
        <SegmentedControl<ViewMode>
          label={t.viewLabel}
          value={view.mode}
          options={modes}
          onChange={(mode): void => {
            dispatch({ type: 'setMode', mode });
          }}
        />
        {view.mode === 'flip' ? (
          <Button
            title={t.flipTitle}
            onClick={(): void => {
              dispatch({ type: 'flip' });
            }}
          >
            {t.flipButton(t[view.shown])}
            <KeyCap shortcut="Space" className="review__keycap" />
          </Button>
        ) : null}
      </div>
      <div className="review__diff" title={t.diffTitle}>
        <Toggle
          checked={view.diff}
          label={t.diff}
          onChange={(diff): void => {
            dispatch({ type: 'setDiff', diff });
          }}
        />
        <KeyCap shortcut="D" className="review__keycap" />
      </div>
    </header>
  );
}
