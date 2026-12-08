export const GUIDE_RUNTIME_CORE_JS = String.raw`
  function fields(root) { return (root || document).querySelectorAll('[data-field]'); }

  function setEditable(on) {
    var list = fields();
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!on) { el.removeAttribute('contenteditable'); continue; }
      try { el.contentEditable = 'plaintext-only'; } catch (err) { el.contentEditable = 'true'; }
    }
  }

  function normalize() {
    var list = fields();
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      var text = el.innerText.replace(/\u00a0/g, ' ').replace(/\n+$/, '');
      var next = text.trim() === '' ? '' : text;
      if (el.textContent !== next || el.children.length > 0) el.textContent = next;
    }
  }

  function setMode(mode) {
    if (mode === 'view') normalize();
    body.setAttribute('data-mode', mode);
    setEditable(mode === 'edit');
    annotSetMode(mode);
  }

  function titleText() { return document.querySelector('[data-field="title"]').textContent.trim(); }

  function fileName() {
    var safe = titleText().replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
    return (safe || ui.fileFallback) + '.html';
  }

  function syncTitle() { document.title = titleText() || ui.fileFallback; }

  function stripAll(root, selector, attr) {
    var list = root.querySelectorAll(selector);
    for (var i = 0; i < list.length; i++) {
      if (attr) list[i].removeAttribute(attr);
      else list[i].remove();
    }
  }

  function serialize() {
    normalize();
    syncTitle();
    var clone = document.documentElement.cloneNode(true);
    var cloneBody = clone.querySelector('body');
    cloneBody.setAttribute('data-mode', 'view');
    cloneBody.removeAttribute('data-tool');
    stripAll(clone, '[data-runtime-only]', null);
    stripAll(clone, '[contenteditable]', 'contenteditable');
    stripAll(clone, '.annot__item[tabindex]', 'tabindex');
    var dragged = clone.querySelectorAll('.is-dragging');
    for (var i = 0; i < dragged.length; i++) dragged[i].classList.remove('is-dragging');
    return '<!doctype html>\n' + clone.outerHTML;
  }

  function save() {
    var blob = new Blob([serialize()], { type: 'text/html;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    state.dirty = false;
  }

  function runAction(action, btn) {
    var step = btn.closest('.step');
    if (action === 'edit') setMode('edit');
    else if (action === 'view') setMode('view');
    else if (action === 'save') save();
    else if (action === 'up') moveStep(step, -1, btn);
    else if (action === 'down') moveStep(step, 1, btn);
    else if (action === 'remove') removeStep(step);
    else if (action === 'undo') { undoLast(); hideToast(); }
    else if (action === 'annot-delete') deleteSelected();
  }

  document.addEventListener('click', function (e) {
    var target = e.target.closest && e.target.closest('[data-action], [data-tool], [data-color]');
    if (!target) return;
    if (target.hasAttribute('data-tool')) setTool(target.getAttribute('data-tool'));
    else if (target.hasAttribute('data-color')) setColor(target.getAttribute('data-color'));
    else runAction(target.getAttribute('data-action'), target);
  });

  document.addEventListener('input', function (e) {
    var field = e.target.closest && e.target.closest('[data-field]');
    if (!field) return;
    markDirty();
    if (field.getAttribute('data-field') === 'title') syncTitle();
  });

  document.addEventListener('paste', function (e) {
    var field = e.target.closest && e.target.closest('[data-field]');
    if (!field || field.contentEditable === 'plaintext-only') return;
    e.preventDefault();
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
  });

  function inTextField(target) {
    return !!(target.closest && target.closest('[data-field], input, textarea'));
  }

  document.addEventListener('keydown', function (e) {
    var key = typeof e.key === 'string' ? e.key.toLowerCase() : '';
    if ((e.metaKey || e.ctrlKey) && key === 's') {
      e.preventDefault();
      save();
      return;
    }
    if (body.getAttribute('data-mode') !== 'edit') return;
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && key === 'z' && !inTextField(e.target)) {
      e.preventDefault();
      undoLast();
      return;
    }
    if (stepKeydown(e) || annotKeydown(e)) return;
    var field = e.target.closest && e.target.closest('[data-field]');
    if (field && field.hasAttribute('data-single-line') && e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      field.blur();
    }
  });

  window.addEventListener('beforeunload', function (e) {
    if (!state.dirty) return;
    e.preventDefault();
    e.returnValue = '';
  });

  setTool('select');
  setMode(body.getAttribute('data-mode') === 'edit' ? 'edit' : 'view');
  renumber();
`;
