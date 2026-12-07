/* The dots that run along the streams into the receipt, drawn on a thread of their own so the page's
   thread stays free for scrolling. site.js measures the hero, draws the lanes and their glow once, and
   hands them over here as a picture; this only moves the dots, 30 times a second, while the hero shows. */
const STEPS = 160;
let canvas = null;
let ctx = null;
let still = null;
let ratio = 1;
let dots = [];
let wanted = false;
let running = false;
let last = 0;
let drawn = 0;
const next = self.requestAnimationFrame
  ? (fn) => self.requestAnimationFrame(fn)
  : (fn) => setTimeout(() => fn(performance.now()), 33);

const paint = () => {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(still, 0, 0);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  for (const dot of dots) {
    ctx.fillStyle = `rgb(${dot.lane.colour})`;
    for (let k = 0; k < 4; k += 1) {
      const t = dot.t - k * 0.016;
      if (t < 0) break;
      const [x, y] = dot.lane.points[Math.round(t * STEPS)];
      ctx.globalAlpha = (0.95 - k * 0.22) * Math.min(1, t * 5);
      ctx.beginPath();
      ctx.arc(x, y, 2.3 - k * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
};

const frame = (now) => {
  if (!running) return;
  next(frame);
  if (now - drawn < 33) return;
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  drawn = now;
  for (const dot of dots) {
    dot.t += dot.v * dt;
    if (dot.t > 1) dot.t -= 1;
  }
  paint();
};

const sync = () => {
  const on = wanted && still !== null && dots.length > 0;
  if (on && !running) {
    running = true;
    last = performance.now();
    next(frame);
  } else if (!on) {
    running = false;
  }
};

self.onmessage = ({ data }) => {
  if (data.canvas) {
    canvas = data.canvas;
    ctx = canvas.getContext("2d");
  }
  if (data.picture) {
    if (still) still.close();
    still = data.picture;
    ratio = data.ratio;
    canvas.width = still.width;
    canvas.height = still.height;
    dots = [];
    for (const lane of data.lanes) {
      for (let j = 0; j < 4; j += 1) dots.push({ lane, t: Math.random(), v: 0.12 + Math.random() * 0.12 });
    }
    paint();
  }
  if ("run" in data) wanted = data.run;
  sync();
};
