import type { JSX } from 'react';

export function EscHint({ label }: { label: string }): JSX.Element {
  return (
    <div className="pin-esc" aria-hidden="true">
      <kbd className="pin-esc__key">esc</kbd>
      <span className="pin-esc__label">{label}</span>
    </div>
  );
}
