import { createKnot } from './geometry.js';

const canvas = document.querySelector('#sculpture');
const motionButton = document.querySelector('#motion-toggle');
const resetButton = document.querySelector('#reset-view');
const sceneStatus = document.querySelector('#scene-status');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const colors = { orange: [0.94, 0.31, 0.105], silver: [0.65, 0.7, 0.74], lime: [0.56, 0.79, 0.13] };
const initial = { x: -0.43, y: 0.45, zoom: 1 };
let rotation = { ...initial }, color = colors.orange, paused = reducedMotion.matches;
let dragging = false, lastPointer = null, visible = true, lastTime = 0, frame = 0, lastLabel = 0;
let gl, program, locations, count, sceneReady = false;

const vertexSource = `
  attribute vec3 aPosition;
  attribute vec3 aNormal;
  uniform vec2 uRotation;
  uniform float uAspect;
  uniform float uZoom;
  varying vec3 vNormal;
  varying vec3 vPosition;
  vec3 rotate(vec3 p) {
    float cx = cos(uRotation.x), sx = sin(uRotation.x);
    float cy = cos(uRotation.y), sy = sin(uRotation.y);
    p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);
    return vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);
  }
  void main() {
    vec3 p = rotate(aPosition);
    vPosition = p;
    vNormal = rotate(aNormal);
    p.z -= 5.6;
    float scale = 2.65 * uZoom;
    gl_Position = vec4(p.x * scale / uAspect, p.y * scale, -1.002 * p.z - 0.2002, -p.z);
  }
`;
const fragmentSource = `
  precision mediump float;
  varying vec3 vNormal;
  varying vec3 vPosition;
  uniform vec3 uColor;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 view = normalize(vec3(0.0, 0.0, 5.6) - vPosition);
    vec3 key = normalize(vec3(-3.0, 4.0, 4.0));
    vec3 fill = normalize(vec3(3.0, 0.7, 2.0));
    float diffuse = max(dot(n, key), 0.0);
    float side = max(dot(n, fill), 0.0);
    float highlight = pow(max(dot(n, normalize(key + view)), 0.0), 65.0);
    float softHighlight = pow(max(dot(n, normalize(fill + view)), 0.0), 22.0);
    float rim = pow(1.0 - max(dot(n, view), 0.0), 3.0);
    vec3 base = uColor * (0.23 + diffuse * 0.77 + side * 0.18);
    vec3 result = base + vec3(1.0, 0.91, 0.77) * highlight * 0.9 + vec3(1.0, 0.79, 0.54) * softHighlight * 0.24;
    result += vec3(0.52, 0.6, 0.35) * rim * 0.21;
    gl_FragColor = vec4(pow(result, vec3(0.87)), 1.0);
  }
`;

function syncMotionButton() {
  motionButton.setAttribute('aria-pressed', String(paused));
  motionButton.setAttribute('aria-label', paused ? 'Lanjutkan putaran otomatis' : 'Jeda putaran otomatis');
}
function showFallback(message) {
  sceneReady = false;
  cancelAnimationFrame(frame);
  frame = 0;
  canvas.hidden = true;
  canvas.style.display = 'none';
  document.querySelector('#canvas-fallback').hidden = false;
  motionButton.disabled = true;
  resetButton.disabled = true;
  document.querySelectorAll('[data-color]').forEach(button => { button.disabled = true; });
  sceneStatus.textContent = message;
  document.querySelector('#stage').dataset.renderer = 'fallback';
}
function compile(type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}
function initScene() {
  gl = canvas.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'low-power' });
  if (!gl) throw new Error('WebGL is not available.');
  const shaders = [compile(gl.VERTEX_SHADER, vertexSource), compile(gl.FRAGMENT_SHADER, fragmentSource)];
  program = gl.createProgram();
  shaders.forEach(shader => gl.attachShader(program, shader));
  gl.linkProgram(program);
  shaders.forEach(shader => gl.deleteShader(shader));
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Unable to link WebGL program.');
  gl.useProgram(program);
  const mesh = createKnot();
  for (const [name, data] of [['aPosition', mesh.positions], ['aNormal', mesh.normals]]) {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, 0, 0);
  }
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
  count = mesh.indices.length;
  locations = Object.fromEntries(['uRotation', 'uAspect', 'uZoom', 'uColor'].map(name => [name, gl.getUniformLocation(program, name)]));
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0, 0, 0, 0);
  sceneReady = true;
  document.querySelector('#stage').dataset.renderer = 'webgl';
  syncMotionButton();
  requestRender();
}
function requestRender() {
  if (sceneReady && !frame && visible && !document.hidden && gl && !gl.isContextLost()) frame = requestAnimationFrame(render);
}
function render(time) {
  frame = 0;
  const delta = Math.min((time - (lastTime || time)) / 1000, 0.05);
  lastTime = time;
  if (!paused && !dragging) rotation.y += delta * 0.22;
  const rect = canvas.getBoundingClientRect();
  const density = Math.min(devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.round(rect.width * density)), height = Math.max(1, Math.round(rect.height * density));
  if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
  gl.viewport(0, 0, width, height);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.uniform2f(locations.uRotation, rotation.x, rotation.y);
  gl.uniform1f(locations.uAspect, width / height);
  gl.uniform1f(locations.uZoom, rotation.zoom);
  gl.uniform3fv(locations.uColor, color);
  gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
  if (paused || dragging || time - lastLabel > 150) {
    document.querySelector('#rotation-label').textContent = `X ${Math.round(rotation.x * 180 / Math.PI)}° · Y ${Math.round(rotation.y * 180 / Math.PI) % 360}°`;
    lastLabel = time;
  }
  if (!paused && visible && !document.hidden) requestRender();
}

canvas.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  dragging = true;
  lastPointer = { x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
  if (!dragging || !lastPointer) return;
  rotation.y += (event.clientX - lastPointer.x) * 0.009;
  rotation.x += (event.clientY - lastPointer.y) * 0.009;
  lastPointer = { x: event.clientX, y: event.clientY };
  requestRender();
});
for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(name, () => { dragging = false; lastPointer = null; });
canvas.addEventListener('wheel', event => {
  // Zoom hanya saat kanvas fokus agar gulir halaman tetap nyaman.
  if (document.activeElement !== canvas) return;
  event.preventDefault();
  rotation.zoom = Math.max(0.7, Math.min(1.35, rotation.zoom - event.deltaY * 0.001));
  requestRender();
}, { passive: false });
canvas.addEventListener('keydown', event => {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', '0'].includes(event.key)) return;
  event.preventDefault();
  if (event.key === 'ArrowLeft') rotation.y -= 0.12;
  if (event.key === 'ArrowRight') rotation.y += 0.12;
  if (event.key === 'ArrowUp') rotation.x -= 0.12;
  if (event.key === 'ArrowDown') rotation.x += 0.12;
  if (event.key === '+' || event.key === '=') rotation.zoom = Math.min(1.35, rotation.zoom + 0.08);
  if (event.key === '-') rotation.zoom = Math.max(0.7, rotation.zoom - 0.08);
  if (event.key === '0') rotation = { ...initial };
  requestRender();
});
motionButton.addEventListener('click', () => { paused = !paused; syncMotionButton(); sceneStatus.textContent = paused ? 'Putaran otomatis dijeda.' : 'Putaran otomatis dilanjutkan.'; requestRender(); });
resetButton.addEventListener('click', () => { rotation = { ...initial }; sceneStatus.textContent = 'Sudut dan ukuran objek diatur ulang.'; requestRender(); });
document.querySelectorAll('[data-color]').forEach(button => button.addEventListener('click', () => {
  color = colors[button.dataset.color];
  document.querySelectorAll('[data-color]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  sceneStatus.textContent = `Warna objek: ${button.getAttribute('aria-label').replace('Warna ', '')}.`;
  requestRender();
}));
reducedMotion.addEventListener('change', event => { paused = event.matches; syncMotionButton(); requestRender(); });
new ResizeObserver(requestRender).observe(canvas);
new IntersectionObserver(entries => { visible = entries[0].isIntersecting; lastTime = 0; if (visible) requestRender(); }).observe(canvas);
document.addEventListener('visibilitychange', () => { lastTime = 0; requestRender(); });
canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); showFallback('Koneksi grafis terputus. Muat ulang halaman untuk mencoba lagi.'); });
try { initScene(); } catch (error) { console.warn('3D scene unavailable:', error.message); showFallback('Tampilan 3D tidak tersedia. Konten portofolio tetap dapat dibaca.'); }

const projects = {
  orbit: { title: 'Orbit — Identitas dalam gerak', description: 'Studi konsep tentang identitas yang tidak berhenti di logo. Bentuk orbital, warna organik, dan gerak menjadi satu bahasa visual yang dapat berkembang di berbagai media.', focus: 'Identitas visual, art direction, motion exploration' },
  form: { title: 'Forma — Sudut pandang baru', description: 'Eksplorasi konsep pengalaman web yang mengajak pengunjung melihat bentuk sehari-hari dari sudut berbeda. Komposisi arsitektural dan interaksi sederhana menjadi titik awalnya.', focus: 'Desain web, front-end, interaksi digital' }
};
const dialog = document.querySelector('#project-dialog');
let projectTrigger;
document.querySelectorAll('[data-project]').forEach(button => button.addEventListener('click', () => {
  const project = projects[button.dataset.project];
  projectTrigger = button;
  document.querySelector('#dialog-title').textContent = project.title;
  document.querySelector('#dialog-description').textContent = project.description;
  document.querySelector('#dialog-focus').textContent = project.focus;
  dialog.showModal();
}));
document.querySelector('#close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) { const rect = dialog.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close(); } });
dialog.addEventListener('close', () => projectTrigger?.focus({ preventScroll: true }));
document.querySelector('#copy-email').addEventListener('click', async () => {
  const status = document.querySelector('#contact-status');
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
    await navigator.clipboard.writeText('email-anda@example.com');
    status.textContent = 'Email contoh disalin. Ganti dengan email asli Anda sebelum publikasi.';
  } catch {
    status.textContent = 'Salin manual: email-anda@example.com (alamat contoh).';
    const range = document.createRange();
    range.selectNodeContents(document.querySelector('#email-label'));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }
});
document.querySelector('#year').textContent = new Date().getFullYear();
