export const GUIDE_ANNOT_GEOM_JS = String.raw`
var annotGeom = (function () {
  function round(n) { return Math.round(n * 10) / 10; }

  function strokeWidth(w, h) { return Math.max(3, round(Math.min(w, h) * 0.006)); }

  function fontSize(w, h) { return Math.max(16, Math.round(Math.min(w, h) * 0.03)); }

  function clamp(n, lo, hi) { return Math.min(hi, Math.max(lo, n)); }

  function toImagePoint(clientX, clientY, box, size) {
    if (!(box.width > 0) || !(box.height > 0)) throw new Error('annotGeom: 빈 이미지 영역');
    return {
      x: round(clamp((clientX - box.left) * size.w / box.width, 0, size.w)),
      y: round(clamp((clientY - box.top) * size.h / box.height, 0, size.h)),
    };
  }

  function normRect(a, b) {
    return {
      x: Math.min(a.x, b.x), y: Math.min(a.y, b.y),
      w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y),
    };
  }

  function isTooSmall(shape) {
    if (shape.type === 'rect' || shape.type === 'arrow') {
      return Math.hypot(shape.b.x - shape.a.x, shape.b.y - shape.a.y) < shape.sw * 2;
    }
    return false;
  }

  function arrowParts(a, b, sw) {
    var len = Math.hypot(b.x - a.x, b.y - a.y);
    var ux = len === 0 ? 1 : (b.x - a.x) / len;
    var uy = len === 0 ? 0 : (b.y - a.y) / len;
    var head = Math.min(sw * 4.5, Math.max(len * 0.6, sw));
    var bx = b.x - ux * head;
    var by = b.y - uy * head;
    var half = head * 0.55;
    var points = [
      [b.x, b.y], [bx - uy * half, by + ux * half], [bx + uy * half, by - ux * half],
    ].map(function (p) { return round(p[0]) + ',' + round(p[1]); }).join(' ');
    return { shaftEnd: { x: round(bx + ux * head * 0.2), y: round(by + uy * head * 0.2) }, points: points };
  }

  function penPath(points) {
    if (points.length === 0) throw new Error('annotGeom: 빈 펜 궤적');
    var d = 'M' + round(points[0].x) + ' ' + round(points[0].y);
    if (points.length === 1) return d + ' l0.01 0';
    for (var i = 1; i < points.length; i++) d += ' L' + round(points[i].x) + ' ' + round(points[i].y);
    return d;
  }

  function haloFor(color) {
    var m = /^#([0-9a-f]{6})$/i.exec(color);
    if (!m) throw new Error('annotGeom: #rrggbb 색이 아님 — ' + color);
    var n = parseInt(m[1], 16);
    var lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    return lum > 0.6 ? 'rgba(0,0,0,0.78)' : 'rgba(255,255,255,0.92)';
  }

  function line(a, b, color, sw) {
    return { tag: 'line', attrs: {
      x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: color, 'stroke-width': sw, 'stroke-linecap': 'round',
    } };
  }

  function spec(shape) {
    var c = shape.color;
    var sw = shape.sw;
    if (shape.type === 'rect') {
      var r = normRect(shape.a, shape.b);
      return [{ tag: 'rect', attrs: {
        x: r.x, y: r.y, width: r.w, height: r.h, rx: sw, fill: 'none', stroke: c, 'stroke-width': sw,
      } }];
    }
    if (shape.type === 'arrow') {
      var p = arrowParts(shape.a, shape.b, sw);
      return [line(shape.a, p.shaftEnd, c, sw), { tag: 'polygon', attrs: { points: p.points, fill: c } }];
    }
    if (shape.type === 'pen') {
      return [{ tag: 'path', attrs: {
        d: penPath(shape.points), fill: 'none', stroke: c, 'stroke-width': sw,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      } }];
    }
    if (shape.type === 'text') {
      return [{ tag: 'text', text: shape.text, attrs: {
        'x': shape.a.x, 'y': shape.a.y, 'font-size': shape.fs, 'font-weight': 700, 'fill': c,
        'stroke': haloFor(c), 'stroke-width': round(shape.fs * 0.18), 'paint-order': 'stroke',
        'stroke-linejoin': 'round', 'dominant-baseline': 'hanging',
      } }];
    }
    throw new Error('annotGeom: 모르는 도형 — ' + shape.type);
  }

  function hitSpec(shape) {
    if (shape.type === 'text') return [];
    var wide = shape.sw * 4;
    var parts = spec(shape);
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var attrs = {};
      for (var k in parts[i].attrs) attrs[k] = parts[i].attrs[k];
      attrs.stroke = 'transparent';
      attrs['stroke-width'] = wide;
      attrs.fill = 'none';
      attrs['class'] = 'annot__hit';
      out.push({ tag: parts[i].tag, attrs: attrs });
    }
    return out;
  }

  return {
    strokeWidth: strokeWidth, fontSize: fontSize, toImagePoint: toImagePoint, normRect: normRect,
    isTooSmall: isTooSmall, arrowParts: arrowParts, penPath: penPath, haloFor: haloFor,
    spec: spec, hitSpec: hitSpec,
  };
})();
`;
