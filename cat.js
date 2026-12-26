const { ipcRenderer } = require('electron');
const ctx = document.getElementById('c').getContext('2d');
const COLORS = { orange: ['#f29a3f', '#c96f1e'], black: ['#3b3b44', '#1f1f26'], gray: ['#9aa0aa', '#6c727c'], white: ['#f6f3ee', '#cfc8bd'] };

let settings = { color: 'orange', size: 1, sound: false, paused: false };
let mode = 'sit', since = 0, idleFrom = 0, facing = 1, t = 0, audio;

function setMode(m) { if (m !== mode) { mode = m; since = t; } }

function meow() {
  if (!settings.sound) return;
  audio = audio || new AudioContext();
  const o = audio.createOscillator(), g = audio.createGain(), now = audio.currentTime;
  o.type = 'triangle';
  o.frequency.setValueAtTime(520, now);
  o.frequency.linearRampToValueAtTime(880, now + 0.12);
  o.frequency.linearRampToValueAtTime(440, now + 0.45);
  g.gain.setValueAtTime(0.001, now);
  g.gain.exponentialRampToValueAtTime(0.15, now + 0.08);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
  o.connect(g).connect(audio.destination);
  o.start(now); o.stop(now + 0.5);
}

ipcRenderer.on('settings', (_, s) => { settings = s; });
ipcRenderer.on('click', () => { setMode('swat'); idleFrom = t; if (Math.random() < 0.3) meow(); });
ipcRenderer.on('move', (_, { moving, dx }) => {
  if (mode === 'swat' && t - since < 0.4) return;
  if (moving) { if (Math.abs(dx) > 3) facing = Math.sign(dx); idleFrom = t; return setMode('walk'); }
  const idle = t - idleFrom;
  if (idle > 20) setMode('nap');
  else if (idle > 12 && idle < 14) setMode('roll');
  else { if (mode !== 'sit' && idle > 8 && idle < 9) meow(); setMode('sit'); }
});

function ellipse(x, y, rx, ry, fill) {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function line(pts, width, color) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); ctx.stroke();
}
function head(x, y, fur, dark, asleep) {
  ctx.fillStyle = fur;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(x + s * 15, y - 4); ctx.lineTo(x + s * 14, y - 24); ctx.lineTo(x + s * 2, y - 14); ctx.fill(); }
  ellipse(x, y, 18, 16, fur);
  const ink = settings.color === 'black' ? '#ffd84d' : '#2a2a30';
  for (const s of [-1, 1]) {
    if (asleep || t % 4 < 0.15) line([x + s * 10, y - 2, x + s * 7, y + 1, x + s * 4, y - 2], 2, ink);
    else ellipse(x + s * 7, y - 2, 2.5, 3.5, ink);
    line([x + s * 8, y + 5, x + s * 16, y + 3, x + s * 24, y + 3], 1, dark);
  }
  ellipse(x, y + 4, 2.5, 2, '#e5737f');
}

function draw() {
  const [fur, dark] = COLORS[settings.color];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 160, 160);
  ctx.translate(80, 80); ctx.scale(settings.size * facing, settings.size);

  if (mode === 'nap') {
    const b = Math.sin(t * 2) * 1.5;
    ellipse(2, 16, 34, 18 + b, fur);
    line([32, 18, 32, 38, -6, 32], 9, dark);
    head(-20, 18, fur, dark, true);
    ctx.scale(facing, 1); ctx.fillStyle = dark; ctx.font = 'bold 14px sans-serif';
    ctx.fillText('z', 8 * facing, -8 - (t * 8) % 14);
    return;
  }
  if (mode === 'roll') ctx.rotate((t - since) * Math.PI);

  const walk = mode === 'walk' ? Math.sin(t * 12) * 7 : 0;
  line([-20, 14, -44, 8, -34 + Math.sin(t * 3) * 6, -16], 8, dark);
  for (const [x, s] of [[-16, 1], [-6, -1], [8, -1], [18, 1]]) line([x, 18, x, 26, x + walk * s, 34], 8, x === -6 || x === 8 ? dark : fur);
  ellipse(0, 14, 26, 16, fur);
  head(18, -4, fur, dark, false);
  if (mode === 'swat') {
    const a = Math.sin(Math.min(t - since, 0.4) / 0.4 * Math.PI);
    line([22, 14, 34, 8, 30 + a * 14, 16 - a * 34], 9, fur);
  }
}

let last = performance.now();
function frame(now) {
  if (!settings.paused) t += (now - last) / 1000;
  last = now;
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
