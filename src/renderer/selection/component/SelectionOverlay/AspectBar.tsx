import { useState, type JSX, type SubmitEvent } from 'react';
import { useLanguage } from '../../../../shared/i18n/use-language';
import {
  ASPECT_MODES,
  formatAspectSize,
  parseAspectInput,
  type AspectMode,
  type AspectSize,
} from '../../../../shared/selection-aspect';
import { Button, SegmentedControl, TextField } from '../../../design-system/component';
import { useAspectChoice } from '../../hook/useAspectChoice';
import { setAspectChoice } from '../../lib/aspect-store';
import { selectionStrings } from '../../lib/strings';

type Strings = (typeof selectionStrings)['ko'];

function modeLabel(mode: AspectMode, t: Strings): string {
  if (mode === 'free') return t.aspectFree;
  if (mode === 'custom') return t.aspectCustom;
  return mode;
}

function CustomAspectForm({ initial }: { initial: AspectSize }): JSX.Element {
  const t = selectionStrings[useLanguage()];
  const [draft, setDraft] = useState(() => formatAspectSize(initial));
  const [invalid, setInvalid] = useState(false);

  const onSubmit = (e: SubmitEvent<HTMLFormElement>): void => {
    e.preventDefault();
    const parsed = parseAspectInput(draft);
    setInvalid(parsed === null);
    if (parsed) setAspectChoice({ mode: 'custom', custom: parsed });
  };

  return (
    <form className="aspect-bar__custom" onSubmit={onSubmit}>
      <TextField
        label={t.aspectCustomField}
        hideLabel
        className="aspect-bar__field"
        value={draft}
        onChange={(value) => {
          setDraft(value);
          setInvalid(false);
        }}
        error={invalid ? t.aspectCustomError : undefined}
        inputMode="decimal"
        spellCheck={false}
        placeholder="3:2"
      />
      <Button type="submit">{t.aspectCustomApply}</Button>
    </form>
  );
}

export function AspectBar({ visible }: { visible: boolean }): JSX.Element {
  const t = selectionStrings[useLanguage()];
  const choice = useAspectChoice();
  const options = ASPECT_MODES.map((mode) => ({ value: mode, label: modeLabel(mode, t) }));
  return (
    <div
      className={['aspect-bar', !visible && 'aspect-bar--hidden'].filter(Boolean).join(' ')}
      onPointerDown={(e) => {
        e.stopPropagation();
      }}
    >
      <span className="aspect-bar__label" aria-hidden="true">{t.aspectLabel}</span>
      <SegmentedControl
        label={t.aspectLabel}
        value={choice.mode}
        options={options}
        onChange={(mode) => {
          setAspectChoice({ ...choice, mode });
        }}
      />
      {choice.mode === 'custom' ? (
        <CustomAspectForm key={formatAspectSize(choice.custom)} initial={choice.custom} />
      ) : null}
      <span className="aspect-bar__keys">{t.aspectKeysHint}</span>
    </div>
  );
}
