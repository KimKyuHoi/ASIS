export const GUIDE_RUNTIME_STEPS_JS = String.raw`
  function allSteps() { return stepsRoot.querySelectorAll('.step'); }

  function stepIndex(step) { return Array.prototype.indexOf.call(allSteps(), step); }

  function countText(n) {
    return (n === 1 ? ui.countTemplateOne : ui.countTemplate).replace('{n}', String(n));
  }

  function renumber() {
    var list = allSteps();
    var count = document.querySelector('[data-count]');
    if (count) count.textContent = countText(list.length);
    for (var i = 0; i < list.length; i++) {
      var img = list[i].querySelector('.shot img');
      if (img) img.alt = ui.stepAltTemplate.replace('{n}', String(i + 1));
    }
  }

  function placeStep(step, index) {
    var others = [];
    var list = allSteps();
    for (var i = 0; i < list.length; i++) if (list[i] !== step) others.push(list[i]);
    stepsRoot.insertBefore(step, index < others.length ? others[index] : null);
    renumber();
  }

  function isHidden(el) { return getComputedStyle(el).visibility === 'hidden'; }

  function refocus(step, btn) {
    if (!btn) return;
    if (!isHidden(btn)) { btn.focus(); return; }
    var other = step.querySelector(btn.getAttribute('data-action') === 'up'
      ? '[data-action="down"]' : '[data-action="up"]');
    if (other && !isHidden(other)) other.focus();
    else step.querySelector('[data-drag-handle]').focus();
  }

  function moveStep(step, dir, btn) {
    var from = stepIndex(step);
    var to = from + dir;
    if (to < 0 || to >= allSteps().length) return;
    placeStep(step, to);
    refocus(step, btn);
    pushUndo(function () { placeStep(step, from); });
  }

  function removeStep(step) {
    var index = stepIndex(step);
    var list = allSteps();
    var neighbor = list[index + 1] || list[index - 1] || null;
    step.remove();
    renumber();
    pushUndo(function () { placeStep(step, index); });
    showToast(ui.stepRemoved);
    if (neighbor) neighbor.querySelector('[data-action="remove"]').focus();
    else toast.querySelector('[data-action="undo"]').focus();
  }

  var toast = document.createElement('div');
  toast.className = 'toast';
  toast.hidden = true;
  toast.setAttribute('role', 'status');
  toast.setAttribute('data-runtime-only', '');
  var toastMsg = document.createElement('span');
  var toastUndo = document.createElement('button');
  toastUndo.type = 'button';
  toastUndo.className = 'btn';
  toastUndo.setAttribute('data-action', 'undo');
  toastUndo.textContent = ui.undo;
  toast.appendChild(toastMsg);
  toast.appendChild(toastUndo);
  body.appendChild(toast);
  var toastTimer = 0;

  function hideToast() { clearTimeout(toastTimer); toast.hidden = true; }

  function showToast(text) {
    toastMsg.textContent = text;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, 6000);
  }

  var drag = null;

  document.addEventListener('dragstart', function (e) {
    var handle = e.target.closest && e.target.closest('[data-drag-handle]');
    if (!handle || body.getAttribute('data-mode') !== 'edit') return;
    var step = handle.closest('.step');
    drag = { step: step, from: stepIndex(step) };
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', '');
    e.dataTransfer.setDragImage(step, 24, 24);
    step.classList.add('is-dragging');
  });

  document.addEventListener('dragover', function (e) {
    if (!drag) return;
    e.preventDefault();
    var over = e.target.closest && e.target.closest('.step');
    if (!over || over === drag.step) return;
    var box = over.getBoundingClientRect();
    var after = e.clientY > box.top + box.height / 2;
    stepsRoot.insertBefore(drag.step, after ? over.nextElementSibling : over);
    renumber();
  });

  document.addEventListener('drop', function (e) { if (drag) e.preventDefault(); });

  document.addEventListener('dragend', function () {
    if (!drag) return;
    var step = drag.step;
    var from = drag.from;
    drag = null;
    step.classList.remove('is-dragging');
    if (stepIndex(step) !== from) pushUndo(function () { placeStep(step, from); });
  });

  function stepKeydown(e) {
    var handle = e.target.closest && e.target.closest('[data-drag-handle]');
    if (!handle || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return false;
    e.preventDefault();
    moveStep(handle.closest('.step'), e.key === 'ArrowUp' ? -1 : 1, handle);
    return true;
  }
`;
