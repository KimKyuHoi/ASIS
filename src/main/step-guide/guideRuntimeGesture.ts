export const GUIDE_RUNTIME_GESTURE_JS = String.raw`
  function startDraw(e, svg) {
    var size = imageSize(svg);
    var p = pointOf(e, svg);
    var shape = { type: tool, color: color, sw: annotGeom.strokeWidth(size.w, size.h), a: p, b: p, points: [p] };
    var g = newItem(svg, tool);
    renderShape(g, shape);
    gesture = { kind: 'draw', svg: svg, g: g, shape: shape };
  }

  function startMove(e, svg, g) {
    var o = offsetOf(g);
    gesture = { kind: 'move', svg: svg, g: g, start: pointOf(e, svg), x0: o.x, y0: o.y, moved: false };
  }

  function updateGesture(e) {
    var p = pointOf(e, gesture.svg);
    if (gesture.kind === 'move') {
      var dx = p.x - gesture.start.x;
      var dy = p.y - gesture.start.y;
      if (dx !== 0 || dy !== 0) gesture.moved = true;
      setOffset(gesture.g, gesture.x0 + dx, gesture.y0 + dy);
      return;
    }
    var shape = gesture.shape;
    if (shape.type === 'pen') {
      var last = shape.points[shape.points.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) < shape.sw * 0.5) return;
      shape.points.push(p);
    } else shape.b = p;
    renderShape(gesture.g, shape);
  }

  function endGesture() {
    var g = gesture.g;
    var done = gesture;
    gesture = null;
    if (done.kind === 'move') {
      if (done.moved) pushUndo(function () { setOffset(g, done.x0, done.y0); });
      return;
    }
    if (annotGeom.isTooSmall(done.shape)) { g.remove(); return; }
    pushUndo(function () { g.remove(); if (selected === g) select(null); });
  }

  function openTextInput(svg, p, item) {
    var size = imageSize(svg);
    var scale = svg.getBoundingClientRect().width / size.w;
    var textEl = item ? item.querySelector('text') : null;
    var fs = textEl ? parseFloat(textEl.getAttribute('font-size')) : annotGeom.fontSize(size.w, size.h);
    var o = item ? offsetOf(item) : { x: 0, y: 0 };
    var at = textEl ? { x: parseFloat(textEl.getAttribute('x')), y: parseFloat(textEl.getAttribute('y')) } : p;
    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'annot-input';
    input.setAttribute('data-runtime-only', '');
    input.setAttribute('aria-label', ui.textPrompt);
    input.placeholder = ui.textPrompt;
    input.value = textEl ? textEl.textContent : '';
    input.style.left = ((at.x + o.x) / size.w * 100) + '%';
    input.style.top = ((at.y + o.y) / size.h * 100) + '%';
    input.style.fontSize = Math.max(12, fs * scale) + 'px';
    input.style.color = item ? item.getAttribute('data-color') : color;
    svg.parentNode.appendChild(input);
    input.focus();
    var finished = false;
    function finish(commit) {
      if (finished) return;
      finished = true;
      var text = input.value.trim();
      input.remove();
      if (!commit) return;
      if (item) editText(item, text);
      else if (text) createText(svg, { a: at, text: text, fs: fs });
    }
    input.addEventListener('keydown', function (e) {
      e.stopPropagation();
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); finish(true); }
      else if (e.key === 'Escape') { e.preventDefault(); finish(false); }
    });
    input.addEventListener('blur', function () { setTimeout(function () { finish(true); }, 0); });
  }

  function createText(svg, t) {
    var g = newItem(svg, 'text');
    renderShape(g, { type: 'text', color: color, sw: 0, a: t.a, text: t.text, fs: t.fs });
    pushUndo(function () { g.remove(); if (selected === g) select(null); });
  }

  function editText(item, text) {
    var textEl = item.querySelector('text');
    var before = textEl.textContent;
    if (!text) { removeItem(item); return; }
    if (text === before) return;
    textEl.textContent = text;
    addTextHit(item);
    pushUndo(function () { textEl.textContent = before; addTextHit(item); });
  }

  function editTextItem(g) {
    openTextInput(g.ownerSVGElement, null, g);
  }

  document.addEventListener('pointerdown', function (e) {
    if (body.getAttribute('data-mode') !== 'edit' || e.button !== 0 || gesture) return;
    var svg = e.target.closest && e.target.closest('svg.annot');
    if (!svg) return;
    var item = e.target.closest('.annot__item');
    if (tool === 'select') {
      if (!item) return;
      e.preventDefault();
      item.focus();
      select(item);
      startMove(e, svg, item);
    } else if (tool === 'text') {
      e.preventDefault();
      var at = pointOf(e, svg);
      setTimeout(function () { openTextInput(svg, at, null); }, 0);
      return;
    } else {
      e.preventDefault();
      startDraw(e, svg);
    }
    svg.setPointerCapture(e.pointerId);
  });

  document.addEventListener('pointermove', function (e) { if (gesture) updateGesture(e); });
  document.addEventListener('pointerup', function () { if (gesture) endGesture(); });
  document.addEventListener('pointercancel', function () { if (gesture) endGesture(); });

  document.addEventListener('dblclick', function (e) {
    var item = e.target.closest && e.target.closest('.annot__item[data-type="text"]');
    if (item && body.getAttribute('data-mode') === 'edit' && tool === 'select') editTextItem(item);
  });

  document.addEventListener('focusin', function (e) {
    var item = e.target.closest && e.target.closest('.annot__item');
    if (item) select(item);
    else if (!(e.target.closest && e.target.closest('.annot-tools'))) select(null);
  });

  function annotKeydown(e) {
    var g = e.target.closest && e.target.closest('.annot__item');
    if (!g) return false;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeItem(g); return true; }
    if (e.key === 'Enter' && g.getAttribute('data-type') === 'text') { e.preventDefault(); editTextItem(g); return true; }
    if (e.key === 'Escape') { g.blur(); return true; }
    var step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step) return false;
    e.preventDefault();
    var size = imageSize(g.ownerSVGElement);
    var unit = Math.max(1, Math.round(Math.min(size.w, size.h) * 0.005)) * (e.shiftKey ? 10 : 1);
    var o = offsetOf(g);
    setOffset(g, o.x + step[0] * unit, o.y + step[1] * unit);
    pushUndo(function () { setOffset(g, o.x, o.y); });
    return true;
  }

  function annotSetMode(mode) {
    if (gesture) endGesture();
    var items = document.querySelectorAll('.annot__item');
    for (var i = 0; i < items.length; i++) {
      if (mode === 'edit') items[i].setAttribute('tabindex', '0');
      else items[i].removeAttribute('tabindex');
    }
    if (mode !== 'edit') select(null);
  }
`;
