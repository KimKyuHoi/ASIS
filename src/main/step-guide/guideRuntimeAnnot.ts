export const GUIDE_RUNTIME_ANNOT_JS = String.raw`
  var SVGNS = 'http://www.w3.org/2000/svg';
  var tool = 'select';
  var color = document.querySelector('[data-color]').getAttribute('data-color');
  var selected = null;
  var gesture = null;

  function imageSize(svg) {
    var vb = svg.viewBox.baseVal;
    return { w: vb.width, h: vb.height };
  }

  function pointOf(e, svg) {
    return annotGeom.toImagePoint(e.clientX, e.clientY, svg.getBoundingClientRect(), imageSize(svg));
  }

  function build(g, parts) {
    for (var i = 0; i < parts.length; i++) {
      var el = document.createElementNS(SVGNS, parts[i].tag);
      for (var k in parts[i].attrs) el.setAttribute(k, String(parts[i].attrs[k]));
      if (typeof parts[i].text === 'string') el.textContent = parts[i].text;
      g.appendChild(el);
    }
  }

  function addTextHit(g) {
    var old = g.querySelector('.annot__hit');
    if (old) old.remove();
    var b = g.querySelector('text').getBBox();
    var pad = 4;
    build(g, [{ tag: 'rect', attrs: { 'class': 'annot__hit annot__hit--box', 'x': b.x - pad,
      'y': b.y - pad, 'width': b.width + pad * 2, 'height': b.height + pad * 2, 'rx': pad,
      'fill': 'transparent', 'stroke': 'transparent', 'stroke-width': pad } }]);
    g.insertBefore(g.lastChild, g.firstChild);
  }

  function renderShape(g, shape) {
    while (g.firstChild) g.removeChild(g.firstChild);
    build(g, annotGeom.hitSpec(shape));
    build(g, annotGeom.spec(shape));
    if (shape.type === 'text') addTextHit(g);
  }

  function newItem(svg, type) {
    var g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('class', 'annot__item');
    g.setAttribute('data-type', type);
    g.setAttribute('data-color', color);
    g.setAttribute('tabindex', '0');
    svg.appendChild(g);
    return g;
  }

  function offsetOf(g) {
    return { x: parseFloat(g.getAttribute('data-dx') || '0'), y: parseFloat(g.getAttribute('data-dy') || '0') };
  }

  function setOffset(g, x, y) {
    g.setAttribute('data-dx', String(x));
    g.setAttribute('data-dy', String(y));
    g.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
  }

  function select(g) {
    selected = g;
    document.querySelector('[data-action="annot-delete"]').disabled = !g;
  }

  function removeItem(g) {
    var parent = g.parentNode;
    var next = g.nextSibling;
    g.remove();
    if (selected === g) select(null);
    pushUndo(function () { parent.insertBefore(g, next && next.parentNode === parent ? next : null); });
  }

  function paint(g, c) {
    g.setAttribute('data-color', c);
    var kids = g.children;
    for (var i = 0; i < kids.length; i++) {
      var el = kids[i];
      if (el.classList.contains('annot__hit')) continue;
      if (el.tagName === 'text') { el.setAttribute('fill', c); el.setAttribute('stroke', annotGeom.haloFor(c)); }
      else if (el.tagName === 'polygon') el.setAttribute('fill', c);
      else el.setAttribute('stroke', c);
    }
  }

  function setTool(name) {
    tool = name;
    body.setAttribute('data-tool', name);
    var btns = document.querySelectorAll('[data-tool]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', String(btns[i].getAttribute('data-tool') === name));
    }
  }

  function setColor(c) {
    color = c;
    var btns = document.querySelectorAll('[data-color]');
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute('aria-pressed', String(btns[i].getAttribute('data-color') === c));
    }
    var g = selected;
    if (!g || g.getAttribute('data-color') === c) return;
    var before = g.getAttribute('data-color');
    paint(g, c);
    pushUndo(function () { paint(g, before); });
  }

  function deleteSelected() { if (selected) removeItem(selected); }
`;
