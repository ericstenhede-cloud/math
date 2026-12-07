'use strict';
const element = id => document.getElementById(id);
const tau = 2 * Math.PI;
const color = { meridian: '#007967', longitude: '#80398e' };
const wallPosition = { meridian: 0.375, longitude: 0.75 };
const slider = element('u');
const offset = element('offset');
const play = element('play');

function wallPoint(curve, exterior, u) {
  const sigma = curve === 'meridian' ? u : wallPosition.longitude;
  const capHeight = curve === 'meridian' ? wallPosition.meridian : u;
  return [sigma, exterior ? capHeight - 2 * sigma : capHeight];
}

// Split an affine lift at every integer height before drawing it in the cut chart.
function pieces(curve, exterior) {
  const [s0, h0] = wallPoint(curve, exterior, 0);
  const [s1, h1] = wallPoint(curve, exterior, 1);
  const cuts = [0, 1];
  for (let k = Math.floor(Math.min(h0, h1)) + 1; k < Math.max(h0, h1); k++) {
    cuts.push((k - h0) / (h1 - h0));
  }
  cuts.sort((a, b) => a - b);
  const result = [];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i];
    const lift = Math.floor(h0 + (h1 - h0) * (a + b) / 2);
    const positions = [0];
    if (h0 === h1 && Number.isInteger(h0)) positions.push(1);
    const n = Math.max(1, Math.ceil(96 * (b - a)));
    for (const copy of positions) {
      result.push(Array.from({ length: n + 1 }, (_, j) => {
        const u = a + (b - a) * j / n;
        return [s0 + (s1 - s0) * u, h0 + (h1 - h0) * u - lift + copy];
      }));
    }
  }
  return result;
}

function periodCopies(value) {
  const fraction = value - Math.floor(value);
  return Math.min(fraction, 1 - fraction) < 1e-10 ? [0, 1] : [fraction];
}
function path(points, stroke, width) {
  const d = points.map(([x, y], i) => (i ? 'L' : 'M') + x.toFixed(2) + ',' + y.toFixed(2)).join('');
  return '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + width + '" stroke-linecap="round"/>';
}
function dot([x, y], stroke, radius) {
  return '<circle cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="' + radius + '" fill="' + stroke + '" stroke="white" stroke-width="1.8"/>';
}

function project(exterior, radius, sigma, height) {
  const a = tau * sigma - 0.34;
  return [(exterior ? 208 : 558) + 146 * radius * Math.cos(a),
    242 - 174 * height - 52 * radius * Math.sin(a)];
}
const wall3D = exterior => ([s, h]) => project(exterior, exterior ? 0.32 : 0.57, s, h);
const wall2D = ([s, h]) => [42 + 294 * s, 133 - 108 * h];
function ring(exterior, r, h) {
  return Array.from({ length: 97 }, (_, i) => project(exterior, r, i / 96, h));
}
function drawFrame() {
  const lines = [];
  for (const h of [0, 1]) {
    const octagon = Array.from({ length: 9 }, (_, i) => project(true, 1, (i + 0.5) / 8, h));
    lines.push(path(octagon, '#91a5a9', 1.2), path(ring(true, 0.32, h), '#91a5a9', 1.2));
    lines.push(path(ring(false, 0.57, h), '#91a5a9', 1.2));
  }
  for (let j = 0; j < 8; j++) {
    lines.push(path([0, 1].map(h => project(true, 1, (j + 0.5) / 8, h)), '#b5c3c4', 1));
  }
  for (const side of [0.34 / tau, 0.5 + 0.34 / tau]) {
    lines.push(path([0, 1].map(h => project(false, 0.57, side, h)), '#b5c3c4', 1));
  }
  lines.push(path([0, 1].map(h => project(false, 0, 0, h)), '#b7394b', 2.5));
  element('frame3d').innerHTML = lines.join('') +
    '<g fill="#42585d" font-size="16" font-family="system-ui" text-anchor="middle"><text x="208" y="316">Punctured octagon</text><text x="558" y="316">Disk cap</text></g>';
}
function drawCurves(active) {
  const curves3D = [];
  for (const exterior of [false, true]) {
    for (const curve of ['meridian', 'longitude']) {
      const traces = pieces(curve, exterior);
      curves3D.push(...traces.map(line => path(line.map(wall3D(exterior)), color[curve], curve === active ? 2.8 : 1.1)));
      if (curve !== active) continue;
      const traces2D = [...traces];
      if (curve === 'longitude' && [0, 1].includes(wallPosition.longitude)) {
        traces2D.push(...traces.map(line => line.map(([s, h]) => [1 - s, h])));
      }
      const id = exterior ? 'exterior' : 'cap';
      element(id).innerHTML = '<rect x="42" y="25" width="294" height="108" fill="#f3f6f3" stroke="#748381"/>' +
        '<g fill="#4a585c" font-family="system-ui" font-size="12"><text x="19" y="31">1</text><text x="19" y="138">0</text><text x="13" y="86">' +
        (exterior ? 't' : 'τ') + '</text><text x="38" y="151">0</text><text x="330" y="151">1</text><text x="169" y="154">σ →</text></g>' +
        traces2D.map(line => path(line.map(wall2D), color[curve], 3)).join('') + '<g id="' + id + '-point"></g>';
    }
  }
  element('curves3d').innerHTML = curves3D.join('');
}
function drawPoints() {
  const u = slider.valueAsNumber / 1000, active = element('curve').value;
  const points3D = [];
  for (const exterior of [false, true]) {
    const [s, h] = wallPoint(active, exterior, u), points2D = [];
    for (const height of periodCopies(h)) {
      points3D.push(dot(wall3D(exterior)([s, height]), color[active], 5.4));
      for (const sigma of periodCopies(s)) points2D.push(dot(wall2D([sigma, height]), color[active], 5.4));
    }
    element((exterior ? 'exterior' : 'cap') + '-point').innerHTML = points2D.join('');
  }
  element('points3d').innerHTML = points3D.join('');
  element('turn').value = u.toFixed(3) + ' turns';
}
function render() {
  const active = element('curve').value;
  const meridian = active === 'meridian';
  element('offsetLabel').textContent = meridian ? 'Meridian height τ' : 'Longitude angle σ';
  element('offsetValue').value = wallPosition[active].toFixed(3) + ' turns';
  element('explanation').textContent = meridian
    ? 'A meridian makes one positive base turn at fixed cap height. Its exterior image descends two fiber turns, giving c − 2h.'
    : 'A longitude makes one positive fiber turn at fixed base angle σ. Its exterior image starts at t = −2σ modulo one and has class h.';
  drawCurves(active);
  drawPoints();
}
let frame = 0;
function stop() {
  cancelAnimationFrame(frame);
  frame = 0;
  play.textContent = 'Play';
  play.setAttribute('aria-pressed', 'false');
}
play.onclick = () => {
  if (frame) { stop(); return; }
  const start = performance.now(), initial = slider.valueAsNumber % 1000;
  play.textContent = 'Pause';
  play.setAttribute('aria-pressed', 'true');
  function step(now) {
    slider.value = Math.min(1000, Math.round(initial + (now - start) / 9));
    drawPoints();
    if (slider.valueAsNumber === 1000) stop();
    else frame = requestAnimationFrame(step);
  }
  frame = requestAnimationFrame(step);
};
slider.oninput = () => { stop(); drawPoints(); };
offset.oninput = () => { wallPosition[element('curve').value] = offset.valueAsNumber / 1000; render(); };
element('curve').onchange = () => {
  stop();
  slider.value = 0;
  offset.value = 1000 * wallPosition[element('curve').value];
  render();
};
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
drawFrame();
render();
