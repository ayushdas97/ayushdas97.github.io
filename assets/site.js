{
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  root.classList.add("ready");

  /* The progress line along the top, and glass on the nav once the page moves. */
  const bar = $(".progress span");
  let scrollQueued = false;
  const onScroll = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => {
      const max = root.scrollHeight - innerHeight;
      bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
      root.classList.toggle("scrolled", scrollY > 12);
      scrollQueued = false;
    });
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Whether the hero is on screen; what moves there stops when it is not. */
  const heroWatchers = [];
  const heroSection = $(".hero");
  if (heroSection && "IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      root.classList.toggle("hero-off", !entry.isIntersecting);
      heroWatchers.forEach((watch) => watch(entry.isIntersecting));
    }).observe(heroSection);
  }

  /* Anything that moves stops while it is off the screen. */
  if ("IntersectionObserver" in window) {
    const pause = new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.classList.toggle("off", !entry.isIntersecting);
    });
    $$("[data-pause]").forEach((el) => pause.observe(el));
  }

  /* Numbers count to their value as they arrive: 17 counts down to 0, 20,858 climbs to match. */
  const counted = new WeakSet();
  const count = (el) => {
    if (counted.has(el)) return;
    counted.add(el);
    if (calm.matches) return;
    const final = el.textContent;
    const to = parseFloat(el.dataset.count);
    const from = parseFloat(el.dataset.from || "0");
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    const show = (v) => prefix + (decimals ? v.toFixed(decimals) : Math.round(v).toLocaleString("en-US")) + suffix;
    const duration = 1200;
    const start = performance.now();
    let done = false;
    const finish = () => { done = true; el.textContent = final; };
    const step = (now) => {
      if (done) return;
      const k = Math.min(1, (now - start) / duration);
      el.textContent = show(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step); else finish();
    };
    el.textContent = show(from);
    requestAnimationFrame(step);
    setTimeout(finish, duration + 400); /* the exact text, even where frames stop */
  };

  /* Sections come in as they scroll into view. */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !calm.matches) {
    const watcher = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("in");
        $$("[data-count]", entry.target).forEach(count);
        watcher.unobserve(entry.target);
      }
    }, { threshold: 0, rootMargin: "0px 0px 0px 0px" });
    reveals.forEach((el) => watcher.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  /* What I build, typed. */
  const typed = $(".typed");
  if (typed && !calm.matches) {
    let words;
    try { words = JSON.parse(typed.dataset.words); } catch { words = [typed.textContent]; }
    let w = 0;
    let i = words[0].length;
    let deleting = true;
    let rounds = 0;
    const tick = () => {
      if (root.classList.contains("hero-off")) { setTimeout(tick, 700); return; }
      const word = words[w];
      if (deleting) {
        i -= 1;
        typed.textContent = word.slice(0, Math.max(0, i));
        if (i <= 0) {
          deleting = false;
          w = (w + 1) % words.length;
          if (w === 0) rounds += 1;
          setTimeout(tick, 280);
          return;
        }
        setTimeout(tick, 22);
        return;
      }
      i += 1;
      typed.textContent = words[w].slice(0, i);
      if (i >= words[w].length) {
        if (rounds >= 2 && w === 0) return; /* twice round is enough; rest on the first */
        deleting = true;
        setTimeout(tick, 2600);
        return;
      }
      setTimeout(tick, 44);
    };
    setTimeout(tick, 2800);
  }

  /* The receipt prints line by line, then stamps itself. */
  const holo = $(".holo");
  const float = $(".float");
  if (holo) {
    const lines = [...holo.children].filter((el) => !el.classList.contains("scan") && !el.classList.contains("stamp"));
    if (calm.matches) {
      float.classList.add("printed");
    } else {
      lines.forEach((el, n) => el.style.setProperty("--i", n));
      holo.classList.add("print");
      setTimeout(() => float.classList.add("printed"), 150 + lines.length * 55 + 400);
    }
  }

  /* The pointer: a soft light behind the page, a lit border on cards, a tilt on the receipt. */
  if (fine.matches) {
    root.classList.add("pointer");
    const light = $(".cursor-light");
    let lx = -999;
    let ly = -999;
    let lightQueued = false;
    addEventListener("pointermove", (event) => {
      lx = event.clientX;
      ly = event.clientY;
      const spot = event.target.closest && event.target.closest(".spot");
      if (spot) {
        const box = spot.getBoundingClientRect();
        spot.style.setProperty("--mx", `${event.clientX - box.left}px`);
        spot.style.setProperty("--my", `${event.clientY - box.top}px`);
      }
      if (!lightQueued) {
        lightQueued = true;
        requestAnimationFrame(() => {
          light.style.transform = `translate3d(${lx}px, ${ly}px, 0)`;
          lightQueued = false;
        });
      }
    }, { passive: true });

    const hero = $(".hero");
    if (holo && hero && !calm.matches) {
      hero.addEventListener("pointermove", (event) => {
        const x = event.clientX / innerWidth - 0.5;
        const y = event.clientY / innerHeight - 0.5;
        holo.style.setProperty("--ry", `${(-9 + x * 16).toFixed(2)}deg`);
        holo.style.setProperty("--rx", `${(4 - y * 10).toFixed(2)}deg`);
      });
      hero.addEventListener("pointerleave", () => {
        holo.style.removeProperty("--ry");
        holo.style.removeProperty("--rx");
      });
    }
  }

  /* Streams of data pouring into the receipt (laptop widths only). The canvas is a strip just wide
     enough for them; the lines and the glow are drawn once, and only the dots move, at 30 frames a second. */
  const canvas = $("#flow");
  if (canvas && canvas.getContext && holo) {
    const ctx = canvas.getContext("2d");
    const still = document.createElement("canvas");
    const colours = ["46,230,255", "79,140,255", "167,139,250"];
    const STEPS = 160;
    let lanes = [];
    let dots = [];
    let ratio = 1;
    let running = false;
    let last = 0;
    let drawn = 0;
    const curve = (p, t) => {
      const u = 1 - t;
      const a = u * u * u;
      const b = 3 * u * u * t;
      const c = 3 * u * t * t;
      const d = t * t * t;
      return [a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0], a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1]];
    };
    const layout = () => {
      lanes = [];
      dots = [];
      if (innerWidth <= 900) {
        canvas.style.display = "none";
        return;
      }
      const box = canvas.parentElement.getBoundingClientRect();
      const card = holo.getBoundingClientRect();
      const words = $(".hero-copy").getBoundingClientRect();
      const from = words.right - box.left + 18;
      const tx = card.left - box.left + 4;
      const left = Math.max(0, from - 24);
      const top = -60;
      const width = Math.max(60, tx + 150 - left);
      const height = box.height - top;
      Object.assign(canvas.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`, display: "block" });
      ratio = Math.min(2, window.devicePixelRatio || 1);
      for (const surface of [canvas, still]) {
        surface.width = Math.max(1, Math.round(width * ratio));
        surface.height = Math.max(1, Math.round(height * ratio));
      }
      const sx0 = from - left;
      const sx1 = Math.max(sx0 + 10, tx - 34 - left);
      const ex = tx - left;
      const ty = card.top - box.top - top + card.height * 0.5;
      const sketch = still.getContext("2d");
      sketch.setTransform(ratio, 0, 0, ratio, 0, 0);
      sketch.clearRect(0, 0, width, height);
      sketch.lineWidth = 1;
      const n = 10;
      for (let k = 0; k < n; k += 1) {
        const up = k % 2 === 0;
        const lane = Math.floor(k / 2) / (n / 2 - 1);
        const sx = sx0 + (sx1 - sx0) * (0.1 + 0.8 * lane);
        const sy = up ? -10 : height + 10;
        const ey = ty + (k - (n - 1) / 2) * card.height * 0.05;
        const bend = up ? ty - card.height * 0.3 : ty + card.height * 0.3;
        const p = [[sx, sy], [sx, bend], [ex - 110, ey], [ex, ey]];
        const colour = colours[k % 3];
        const points = [];
        for (let i = 0; i <= STEPS; i += 1) points.push(curve(p, i / STEPS));
        lanes.push({ points, colour });
        const line = sketch.createLinearGradient(sx, sy, ex, ey);
        line.addColorStop(0, `rgba(${colour},0)`);
        line.addColorStop(1, `rgba(${colour},0.3)`);
        sketch.strokeStyle = line;
        sketch.beginPath();
        sketch.moveTo(p[0][0], p[0][1]);
        sketch.bezierCurveTo(p[1][0], p[1][1], p[2][0], p[2][1], p[3][0], p[3][1]);
        sketch.stroke();
      }
      const glow = sketch.createRadialGradient(ex, ty, 0, ex, ty, 130);
      glow.addColorStop(0, "rgba(46,230,255,0.2)");
      glow.addColorStop(1, "rgba(46,230,255,0)");
      sketch.fillStyle = glow;
      sketch.fillRect(ex - 130, ty - 130, 260, 260);
      for (const lane of lanes) {
        for (let j = 0; j < 4; j += 1) dots.push({ lane, t: Math.random(), v: 0.12 + Math.random() * 0.12 });
      }
    };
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
      requestAnimationFrame(frame);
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
    const start = () => {
      if (running || calm.matches || !lanes.length || document.hidden || root.classList.contains("hero-off")) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    };
    const stop = () => { running = false; };
    const refresh = () => {
      layout();
      if (lanes.length) paint();
      start();
    };
    refresh();
    setTimeout(refresh, 900); /* once the receipt has printed and settled */
    if ("ResizeObserver" in window) new ResizeObserver(refresh).observe(canvas.parentElement);
    heroWatchers.push((on) => (on ? start() : stop()));
    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  }

  /* The product tour: tabs with a highlight that slides, arrow keys, Home and End. */
  const tabs = $$("[role=tab]");
  const ink = $(".tab-ink");
  let current = tabs.find((tab) => tab.getAttribute("aria-selected") === "true") || tabs[0];
  const moveInk = () => {
    if (!ink || !current) return;
    ink.style.width = `${current.offsetWidth}px`;
    ink.style.transform = `translateX(${current.offsetLeft}px)`;
  };
  const choose = (tab, focus) => {
    for (const each of tabs) {
      const on = each === tab;
      each.setAttribute("aria-selected", String(on));
      each.tabIndex = on ? 0 : -1;
      document.getElementById(each.getAttribute("aria-controls")).hidden = !on;
    }
    current = tab;
    moveInk();
    if (focus) tab.focus();
    const strip = tab.parentElement;
    strip.scrollTo({ left: tab.offsetLeft - 16, behavior: calm.matches ? "auto" : "smooth" });
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => choose(tab));
    tab.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: tabs.length - 1 - i }[event.key];
      if (step === undefined) return;
      event.preventDefault();
      choose(tabs[(i + step + tabs.length) % tabs.length], true);
    });
  });
  moveInk();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveInk);
  addEventListener("resize", moveInk);

  /* A screenshot, large. */
  const zoom = $("#zoom");
  const zoomImg = $("#zoom-img");
  const zoomCap = $("#zoom-cap");
  const open = (src, alt) => {
    zoomImg.src = src;
    zoomImg.alt = alt;
    zoomCap.textContent = alt;
    if (typeof zoom.showModal === "function") zoom.showModal();
  };
  for (const shot of $$(".shot")) {
    const img = $("img", shot);
    shot.tabIndex = 0;
    shot.setAttribute("role", "button");
    shot.setAttribute("aria-label", `Enlarge: ${img.alt}`);
    shot.addEventListener("click", () => open(img.currentSrc || img.src, img.alt));
    shot.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open(img.currentSrc || img.src, img.alt);
      }
    });
  }
  for (const button of $$("[data-zoom]")) {
    button.addEventListener("click", () => open(button.dataset.zoom, button.dataset.alt));
  }
  zoom.addEventListener("click", (event) => {
    if (event.target === zoom) zoom.close();
  });

  /* The terminal types what was really run in Trilaya's repository. */
  const term = $(".term");
  if (term && !calm.matches && "IntersectionObserver" in window) {
    const lines = $$(".ln", term);
    const texts = lines.map((line) => line.textContent);
    lines.forEach((line) => { line.hidden = true; });
    const typing = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      typing.disconnect();
      let n = 0;
      const next = () => {
        if (n >= lines.length) return;
        const line = lines[n];
        const text = texts[n];
        n += 1;
        line.hidden = false;
        if (!line.classList.contains("cmd")) {
          line.textContent = text;
          setTimeout(next, 320);
          return;
        }
        let k = 0;
        line.textContent = "";
        const key = () => {
          k += 1;
          line.textContent = text.slice(0, k);
          if (k < text.length) setTimeout(key, 14 + Math.random() * 22);
          else setTimeout(next, 220);
        };
        key();
      };
      setTimeout(next, 350);
    }, { threshold: 0.35 });
    typing.observe(term);
  }

  /* The brochure, a page at a time. */
  const pages = $("#pages");
  const sheets = $$("figure", pages);
  const counter = $("#count");
  const prev = $("#prev");
  const next = $("#next");
  let page = 0;
  const go = (i) => {
    page = Math.max(0, Math.min(sheets.length - 1, i));
    pages.scrollTo({ left: sheets[page].offsetLeft - sheets[0].offsetLeft, behavior: calm.matches ? "auto" : "smooth" });
  };
  const settle = () => {
    const start = pages.scrollLeft + sheets[0].offsetLeft;
    let best = 0;
    sheets.forEach((sheet, i) => {
      if (Math.abs(sheet.offsetLeft - start) < Math.abs(sheets[best].offsetLeft - start)) best = i;
    });
    const edge = start + pages.clientWidth + 4;
    let lastSeen = best;
    sheets.forEach((sheet, i) => { if (i > best && sheet.offsetLeft + sheet.offsetWidth <= edge) lastSeen = i; });
    page = best;
    counter.textContent = lastSeen > best ? `${best + 1}–${lastSeen + 1} / ${sheets.length}` : `${best + 1} / ${sheets.length}`;
    prev.disabled = pages.scrollLeft <= 4;
    next.disabled = pages.scrollLeft + pages.clientWidth >= pages.scrollWidth - 4;
  };
  let pageQueued = 0;
  pages.addEventListener("scroll", () => {
    cancelAnimationFrame(pageQueued);
    pageQueued = requestAnimationFrame(settle);
  }, { passive: true });
  prev.addEventListener("click", () => go(page - 1));
  next.addEventListener("click", () => go(page + 1));
  pages.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") { event.preventDefault(); go(page + 1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); go(page - 1); }
  });
  settle();

  /* Copy the email address; select it where the clipboard is refused. */
  const copy = $("#copy");
  const email = $("#email");
  copy.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      copy.textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(email);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copy.textContent = "Selected: press Ctrl+C";
    }
    setTimeout(() => { copy.textContent = "Copy email"; }, 2400);
  });

  /* Sections far down are skipped until they come near, so the tab highlight and the pager measure again then. */
  if ("IntersectionObserver" in window) {
    const remeasure = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        moveInk();
        settle();
      }
    });
    [$(".tour"), pages].forEach((el) => el && remeasure.observe(el));
  }

  /* A PDF link shows only where the PDF is actually served. */
  if (/^https?:$/.test(location.protocol)) {
    const asked = new Map();
    for (const link of $$(".pdf-link")) {
      const url = link.getAttribute("href");
      if (!asked.has(url)) {
        asked.set(url, fetch(url, { method: "HEAD" })
          .then((answer) => answer.ok && !/html/.test(answer.headers.get("content-type") || ""))
          .catch(() => false));
      }
      asked.get(url).then((there) => { if (!there) link.hidden = true; });
    }
  }
}
