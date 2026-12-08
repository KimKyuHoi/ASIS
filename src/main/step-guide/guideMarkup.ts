import type { GuideDraftStep } from '../../shared/step-guide';
import type { GuideCopy } from './guideCopy';
import { escapeHtml, safeImageDataUrl } from './guideEscape';

const ANNOT_COLORS = [
  { hex: '#ff383c', key: 'red' },
  { hex: '#ef6410', key: 'orange' },
  { hex: '#ffcc00', key: 'yellow' },
  { hex: '#34c759', key: 'green' },
  { hex: '#0088ff', key: 'blue' },
  { hex: '#1d1d1f', key: 'black' },
] as const;

const TOOL_ICONS = {
  select: '<path d="M5 3l12 8-5.5 1.2L9 18z" fill="currentColor"/>',
  rect: '<rect x="3.5" y="5.5" width="15" height="11" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  arrow: '<path d="M4 18L17 5M17 5h-7M17 5v7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  pen: '<path d="M3 17c3-1 4-6 7-6s2 5 5 5 3-4 4-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  text: '<path d="M5 5h12M11 5v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
} as const;

function toolButton(tool: keyof typeof TOOL_ICONS, label: string): string {
  const l = escapeHtml(label);
  return `<button type="button" class="annot-tools__btn" data-tool="${tool}" aria-pressed="${tool === 'select'}" title="${l}" aria-label="${l}"><svg viewBox="0 0 22 22" width="18" height="18" aria-hidden="true">${TOOL_ICONS[tool]}</svg></button>`;
}

function annotTools(t: GuideCopy): string {
  const swatches = ANNOT_COLORS.map((c, i) => {
    const l = escapeHtml(t.colors[c.key]);
    return `<button type="button" class="swatch" data-color="${c.hex}" aria-pressed="${i === 0}" title="${l}" aria-label="${l}" style="background:${c.hex}"></button>`;
  }).join('');
  const del = escapeHtml(t.annotDelete);
  return `<div class="annot-tools" role="toolbar" aria-label="${escapeHtml(t.annotToolbar)}">
    ${toolButton('select', t.toolSelect)}${toolButton('rect', t.toolRect)}${toolButton('arrow', t.toolArrow)}${toolButton('pen', t.toolPen)}${toolButton('text', t.toolText)}
    <span class="annot-tools__sep" aria-hidden="true"></span>${swatches}
    <button type="button" class="annot-tools__btn" data-action="annot-delete" disabled title="${del}" aria-label="${del}"><svg viewBox="0 0 22 22" width="18" height="18" aria-hidden="true"><path d="M5 7h12M9 7V5h4v2M7 7l1 11h6l1-11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg></button>
  </div>`;
}

export function renderBar(t: GuideCopy): string {
  return `<div class="bar">
  <span class="bar__hint">${escapeHtml(t.editingHint)}</span>
  ${annotTools(t)}
  <button type="button" class="btn" data-action="edit" title="${escapeHtml(t.editTitle)}">${escapeHtml(t.edit)}</button>
  <button type="button" class="btn" data-action="view" title="${escapeHtml(t.doneTitle)}">${escapeHtml(t.done)}</button>
  <button type="button" class="btn btn--primary" data-action="save" title="${escapeHtml(t.saveTitle)}">${escapeHtml(t.save)}</button>
</div>`;
}

export function renderStepHtml(t: GuideCopy, step: GuideDraftStep, order: number): string {
  const alt = escapeHtml(t.stepAltTemplate.replace('{n}', String(order)));
  const app = step.appName ? `<span class="step__app">${escapeHtml(step.appName)}</span>` : '';
  const drag = escapeHtml(t.dragHandle);
  const up = escapeHtml(t.moveUp);
  const down = escapeHtml(t.moveDown);
  const w = Math.round(step.width);
  const h = Math.round(step.height);

  return `    <li class="step" data-kind="${step.kind}">
      <div class="step__head">
        <span class="step__num" aria-hidden="true"></span>
        <div class="step__body">
          ${app}
          <h2 class="step__caption" data-field="caption" data-single-line data-placeholder="${escapeHtml(t.captionPlaceholder)}">${escapeHtml(step.caption)}</h2>
          <p class="step__note" data-field="note" data-placeholder="${escapeHtml(t.notePlaceholder)}">${escapeHtml(step.note)}</p>
        </div>
        <div class="step__tools">
          <button type="button" class="tool step__drag" data-drag-handle draggable="true" title="${drag}" aria-label="${drag}">⠿</button>
          <button type="button" class="tool" data-action="up" title="${up}" aria-label="${up}">↑</button>
          <button type="button" class="tool" data-action="down" title="${down}" aria-label="${down}">↓</button>
          <button type="button" class="tool tool--danger" data-action="remove">${escapeHtml(t.remove)}</button>
        </div>
      </div>
      <figure class="shot">
        <img src="${safeImageDataUrl(step.imageDataUrl)}" alt="${alt}" width="${w}" height="${h}" draggable="false" />
        <svg class="annot" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"></svg>
      </figure>
    </li>`;
}
