export const GUIDE_EDIT_CSS = `
.bar { flex-wrap: wrap; }
.bar__hint { flex: 1 1 0; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.annot-tools {
  display: none; align-items: center; gap: 2px;
  margin-right: 6px; padding-right: 8px; border-right: 1px solid var(--separator);
}
body[data-mode='edit'] .annot-tools { display: flex; }
.annot-tools__btn {
  appearance: none; border: none; background: transparent; color: var(--label);
  width: 30px; height: 30px; border-radius: 8px; display: grid; place-items: center; cursor: pointer;
}
.annot-tools__btn:hover { background: var(--fill); }
.annot-tools__btn[aria-pressed='true'] { background: var(--accent-soft); color: var(--accent-ink); }
.annot-tools__btn:disabled { opacity: 0.35; cursor: default; background: transparent; }
.annot-tools__sep { width: 1px; height: 18px; margin: 0 4px; background: var(--separator); }
.swatch {
  appearance: none; width: 20px; height: 20px; margin: 0 2px; padding: 0; border-radius: 50%;
  border: 2px solid var(--page); box-shadow: 0 0 0 1px var(--separator); cursor: pointer;
}
.swatch[aria-pressed='true'] { box-shadow: 0 0 0 2px var(--accent); }
.annot-tools__btn:focus-visible, .swatch:focus-visible, .tool:focus-visible {
  outline: 2px solid var(--accent); outline-offset: 2px;
}

.annot {
  position: absolute; inset: 0; width: 100%; height: 100%;
  pointer-events: none; touch-action: none;
}
.annot * { pointer-events: none; }
.annot text { font-family: var(--font-ui); }
body[data-mode='edit'][data-tool='select'] .annot .annot__hit { pointer-events: stroke; cursor: move; }
body[data-mode='edit'][data-tool='select'] .annot .annot__hit--box { pointer-events: all; }
body[data-mode='edit']:not([data-tool='select']) .annot { pointer-events: all; cursor: crosshair; }
body[data-mode='edit'][data-tool='text'] .annot { cursor: text; }
.annot__item { outline: none; }
.annot__item:focus .annot__hit { stroke: rgba(10, 132, 255, 0.45); }
.annot__item:focus .annot__hit--box { fill: rgba(10, 132, 255, 0.12); }
.annot-input {
  position: absolute; z-index: 2; min-width: 8em; max-width: 90%; margin: 0; padding: 2px 4px;
  border: 2px solid var(--accent); border-radius: 4px; background: rgba(255, 255, 255, 0.95);
  font-family: var(--font-ui); font-weight: 700; line-height: 1.2;
}

.step__drag { cursor: grab; }
.step.is-dragging { opacity: 0.45; }

.toast {
  position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 20;
  display: flex; align-items: center; gap: 12px; padding: 6px 6px 6px 16px; border-radius: 999px;
  background: #1d1d1f; color: #fff; font-size: 14px; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
}
.toast[hidden] { display: none; }

@media (max-width: 900px) {
  body[data-mode='edit'] .bar__hint { display: none; }
}
@media print {
  :root {
    color-scheme: light;
    --page: #ffffff;
    --label: rgba(0, 0, 0, 0.847);
    --label-secondary: rgba(0, 0, 0, 0.498);
    --separator: rgba(0, 0, 0, 0.098);
    --group: rgba(0, 0, 0, 0.027);
    --accent-ink: #a63c0a;
  }
  .annot-tools, .toast, .annot-input, .annot__hit { display: none !important; }
  [data-field]:empty { display: none; }
}
`;
