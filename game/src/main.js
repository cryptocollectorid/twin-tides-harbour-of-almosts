// main.js — TWIN TIDES: a spot-the-difference game in three picture-book
// scenes. Two near-identical paintings sit side by side; twelve "almosts"
// hide in the right-hand one. Click either picture (or steer the mirrored
// crosshair with the keyboard and press Enter) to ring each difference.
// Streaks multiply your score, wrong guesses cost time, hints sparkle.
//
// Screenshot staging (deterministic, same code path as play):
//   ?shot=title | play | level2 | win     (&seed=<n> accepted, scenes fixed)

// LEVELS/SW/SH come from art.js, sfx from audio.js (classic scripts so
// index.html plays straight from file:// with no server and no network).

const cv = document.getElementById("game");
const c = cv.getContext("2d");
const statusEl = document.getElementById("status");
const W = 1280, H = 480;
const PANEL_Y = 62, PANEL_L = 14, PANEL_R = 654; // each panel is SW x SH
const LEVEL_TIME = 180;

const params = new URLSearchParams(location.search);
const SHOT = params.get("shot");

const G = {
  state: "title",          // title | play | pause | help | clear | over
  level: 0,
  found: new Set(),
  score: 0, streak: 0, bestStreak: 0,
  mistakes: 0, hints: 3, hintsUsed: 0,
  timeLeft: LEVEL_TIME,
  cross: { x: SW / 2, y: SH / 2, show: false },
  mouse: null,
  hintIdx: -1, hintUntil: 0,
  marks: [],               // fading mistake X marks {x,y,until}
  pops: new Map(),         // diff idx -> found-at time (ring pop)
  particles: [], floaters: [],
  message: "",
  shakeUntil: 0,
  t: 0, lastTickSec: -1,
  totalFound: 0,
};
const level = () => LEVELS[G.level];
const remaining = () => level().diffs.length - G.found.size;
const announce = (s) => { statusEl.textContent = s; };

function startLevel(i, keepScore = true) {
  G.level = i;
  G.found = new Set(); G.pops.clear();
  G.streak = 0; G.mistakes = 0; G.hints = 3; G.hintsUsed = 0;
  G.timeLeft = LEVEL_TIME; G.hintIdx = -1;
  G.marks = []; G.particles = []; G.floaters = [];
  if (!keepScore) { G.score = 0; G.totalFound = 0; G.bestStreak = 0; }
  G.state = "play";
  G.message = `Find ${level().diffs.length} almosts in ${level().name}.`;
  announce(G.message);
}

function guess(x, y) {
  if (G.state !== "play") return;
  const diffs = level().diffs;
  let best = -1, bestD = 1e9;
  diffs.forEach((df, i) => {
    const dist = Math.hypot(x - df.x, y - df.y);
    if (dist < bestD) { bestD = dist; best = i; }
  });
  if (best >= 0 && bestD <= diffs[best].r + 8) {
    if (G.found.has(best)) return; // already ringed: no penalty
    G.found.add(best);
    G.pops.set(best, G.t);
    G.streak += 1; G.bestStreak = Math.max(G.bestStreak, G.streak);
    G.totalFound += 1;
    const pts = 100 + (G.streak - 1) * 40 + Math.floor(G.timeLeft / 6);
    G.score += pts;
    if (G.hintIdx === best) G.hintIdx = -1;
    G.message = `Found: ${diffs[best].label}. ${remaining()} to go.`;
    announce(G.message);
    G.floaters.push({ x: diffs[best].x, y: diffs[best].y - diffs[best].r - 8, text: `+${pts}`, until: G.t + 1.4 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      G.particles.push({
        x: diffs[best].x, y: diffs[best].y,
        vx: Math.cos(a) * (36 + (i % 4) * 14), vy: Math.sin(a) * (36 + (i % 3) * 14) - 22,
        until: G.t + 0.75, col: ["#ffd97a", "#ff8fa3", "#9be7c4", "#ffffff"][i % 4],
      });
    }
    sfx.found(G.streak);
    if (remaining() === 0) {
      const bonus = Math.floor(G.timeLeft) * 5;
      G.score += bonus;
      G.state = "clear";
      G.message = `Scene complete! Time bonus +${bonus}.`;
      announce(G.message);
      sfx.clear();
    }
  } else {
    G.mistakes += 1; G.streak = 0;
    G.timeLeft = Math.max(0, G.timeLeft - 5);
    G.score = Math.max(0, G.score - 40);
    G.marks.push({ x, y, until: G.t + 0.9 });
    G.shakeUntil = G.t + 0.28;
    G.message = "Not there — that bit is identical. −5 seconds.";
    announce(G.message);
    sfx.mistake();
  }
}

function useHint() {
  if (G.state !== "play" || G.hints <= 0) return;
  const open = level().diffs.map((_, i) => i).filter((i) => !G.found.has(i));
  if (!open.length) return;
  G.hints -= 1; G.hintsUsed += 1;
  G.score = Math.max(0, G.score - 75);
  G.hintIdx = open[Math.floor(Math.random() * open.length)];
  G.hintUntil = G.t + 2.6;
  G.message = "A hint sparkles somewhere on both pictures…";
  announce(G.message);
  sfx.hint();
}

function stars() {
  let s = 3;
  if (G.mistakes >= 3 || G.hintsUsed >= 2) s = 2;
  if (G.mistakes >= 6 || G.hintsUsed >= 3) s = 1;
  return s;
}

// --- staging for screenshots -------------------------------------------------
function stage(shot) {
  const freeze = (lvl, foundIdx, patch) => {
    startLevel(lvl, false);
    G.state = "play";
    foundIdx.forEach((i) => { G.found.add(i); G.pops.set(i, -10); });
    Object.assign(G, patch);
    G.t = 1.7;
  };
  if (shot === "title") { G.state = "title"; G.level = 0; G.t = 1.7; }
  else if (shot === "play") {
    freeze(0, [0, 2, 4, 6, 9], {
      score: 1250, streak: 4, bestStreak: 4, mistakes: 1, hints: 2, hintsUsed: 1,
      timeLeft: 134, totalFound: 5,
      message: "Found: the pier sign. 7 to go.",
      cross: { x: 402, y: 300, show: true },
      hintIdx: 7, hintUntil: 99,
    });
    G.floaters.push({ x: 556, y: 252, text: "+240", until: 99 });
  } else if (shot === "level2") {
    freeze(1, [0, 2, 4, 10], {
      score: 2680, streak: 3, bestStreak: 6, mistakes: 2, hints: 3,
      timeLeft: 161, totalFound: 16,
      message: "Found: the vendor's hat. 8 to go.",
      cross: { x: 74, y: 266, show: true },
    });
    G.floaters.push({ x: 392, y: 200, text: "+205", until: 99 });
  } else if (shot === "win") {
    freeze(2, LEVELS[2].diffs.map((_, i) => i), {
      score: 5210, streak: 8, bestStreak: 9, mistakes: 2, hints: 2, hintsUsed: 1,
      timeLeft: 96, totalFound: 36,
      message: "Every almost found. The glasshouse is itself again.",
    });
    G.state = "clear";
  }
}
if (SHOT) stage(SHOT);

// --- input -------------------------------------------------------------------
const BUTTONS = [
  { id: "hint", x: 900, label: () => `✦ HINT ×${G.hints}` },
  { id: "pause", x: 998, label: () => (G.state === "pause" ? "▶ RESUME" : "❚❚ PAUSE") },
  { id: "help", x: 1096, label: () => "? HELP" },
  { id: "mute", x: 1196, label: () => (sfx.muted ? "♪ OFF" : "♪ ON") },
];
const BTN_Y = 456, BTN_H = 20;
function toCanvas(e) {
  const r = cv.getBoundingClientRect();
  return [(e.clientX - r.left) * (W / r.width), (e.clientY - r.top) * (H / r.height)];
}
function sceneAt(px, py) {
  const y = py - PANEL_Y;
  if (y < 0 || y > SH) return null;
  if (px >= PANEL_L && px <= PANEL_L + SW) return { x: px - PANEL_L, y };
  if (px >= PANEL_R && px <= PANEL_R + SW) return { x: px - PANEL_R, y };
  return null;
}
cv.addEventListener("pointermove", (e) => {
  const [px, py] = toCanvas(e);
  const s = sceneAt(px, py);
  G.mouse = s;
  if (s) { G.cross.x = s.x; G.cross.y = s.y; G.cross.show = true; }
});
cv.addEventListener("pointerdown", (e) => {
  sfx.unlock();
  const [px, py] = toCanvas(e);
  for (const b of BUTTONS) {
    if (py >= BTN_Y && py <= BTN_Y + BTN_H && px >= b.x && px <= b.x + (b.id === "mute" ? 72 : 92)) {
      pressButton(b.id); return;
    }
  }
  if (G.state === "title") { startLevel(G.level, false); sfx.click(); return; }
  if (G.state === "clear") { nextAfterClear(); return; }
  if (G.state === "over") { startLevel(G.level); return; }
  if (G.state === "pause" || G.state === "help") { G.state = "play"; return; }
  const s = sceneAt(px, py);
  if (s) { G.cross.x = s.x; G.cross.y = s.y; G.cross.show = true; guess(s.x, s.y); }
});
function pressButton(id) {
  if (id === "hint") useHint();
  else if (id === "pause" && (G.state === "play" || G.state === "pause"))
    G.state = G.state === "pause" ? "play" : "pause";
  else if (id === "help") G.state = G.state === "help" ? "play" : "help";
  else if (id === "mute") { sfx.toggleMute(); }
  sfx.click();
}
function nextAfterClear() {
  if (G.level < LEVELS.length - 1) startLevel(G.level + 1);
  else { G.state = "title"; G.level = 0; G.found = new Set(); G.score = 0; }
  sfx.click();
}
addEventListener("keydown", (e) => {
  const k = e.key;
  if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(k)) e.preventDefault();
  sfx.unlock();
  if (G.state === "title") {
    if (k >= "1" && k <= "3") G.level = Number(k) - 1;
    else if (k === "Enter" || k === " ") startLevel(G.level, false);
    return;
  }
  if (G.state === "clear") { if (k === "Enter" || k === " ") nextAfterClear(); return; }
  if (G.state === "over") { if (k === "Enter" || k === " " || k === "r" || k === "R") startLevel(G.level); return; }
  if (k === "p" || k === "P" || k === "Escape") { pressButton("pause"); return; }
  if (k === "?") { pressButton("help"); return; }
  if (G.state !== "play") return;
  const step = e.shiftKey ? 3 : 15;
  const move = (dx, dy) => {
    G.cross.x = Math.max(4, Math.min(SW - 4, G.cross.x + dx));
    G.cross.y = Math.max(4, Math.min(SH - 4, G.cross.y + dy));
    G.cross.show = true;
  };
  if (k === "ArrowLeft" || k === "a" || k === "A") move(-step, 0);
  else if (k === "ArrowRight" || k === "d" || k === "D") move(step, 0);
  else if (k === "ArrowUp" || k === "w" || k === "W") move(0, -step);
  else if (k === "ArrowDown" || k === "s" || k === "S") move(0, step);
  else if (k === "Enter" || k === " ") guess(G.cross.x, G.cross.y);
  else if (k === "h" || k === "H") useHint();
  else if (k === "m" || k === "M") pressButton("mute");
  else if (k === "r" || k === "R") startLevel(G.level);
});

// --- painting ----------------------------------------------------------------
function rr(x, y, w, h, r, f) { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
function tx(s, x, y, size, f, align = "center", weight = 700, font = "Georgia, serif") {
  c.fillStyle = f; c.textAlign = align; c.textBaseline = "middle";
  c.font = `${weight} ${size}px ${font}`;
  c.fillText(s, x, y);
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function drawPanel(px, variant, label) {
  c.save();
  c.beginPath(); c.roundRect(px, PANEL_Y, SW, SH, 10); c.clip();
  c.translate(px, PANEL_Y);
  level().draw(c, variant, G.t);
  // found rings on BOTH pictures
  for (const i of G.found) {
    const df = level().diffs[i];
    const age = Math.min(1, (G.t - (G.pops.get(i) ?? -10)) / 0.35);
    const pop = 1 + (1 - age) * 0.55;
    const r = df.r * pop;
    c.strokeStyle = "rgba(255,255,255,.95)"; c.lineWidth = 5;
    c.beginPath(); c.arc(df.x, df.y, r, 0, 7); c.stroke();
    c.strokeStyle = "#e4572e"; c.lineWidth = 3;
    c.beginPath(); c.arc(df.x, df.y, r, 0, 7); c.stroke();
    const bx = df.x + r * 0.72, by = df.y - r * 0.72;
    c.fillStyle = "#2e9d5c"; c.beginPath(); c.arc(bx, by, 10, 0, 7); c.fill();
    c.strokeStyle = "#fff"; c.lineWidth = 2.6; c.lineCap = "round";
    c.beginPath(); c.moveTo(bx - 4.5, by); c.lineTo(bx - 1, by + 4); c.lineTo(bx + 5, by - 4); c.stroke();
  }
  // hint sparkle
  if (G.hintIdx >= 0 && G.t < G.hintUntil && !G.found.has(G.hintIdx)) {
    const df = level().diffs[G.hintIdx];
    const ph = (G.t % 0.9) / 0.9;
    c.strokeStyle = `rgba(255,205,60,${0.95 - ph * 0.6})`; c.lineWidth = 3.5;
    c.beginPath(); c.arc(df.x, df.y, df.r * (0.7 + ph * 0.7), 0, 7); c.stroke();
    tx("✦", df.x + df.r, df.y - df.r, 22, "#ffcd3c");
  }
  // mistake X marks
  for (const m of G.marks) {
    const a = Math.max(0, Math.min(1, (m.until - G.t) / 0.5));
    c.strokeStyle = `rgba(220,50,50,${a})`; c.lineWidth = 4.5; c.lineCap = "round";
    c.beginPath();
    c.moveTo(m.x - 11, m.y - 11); c.lineTo(m.x + 11, m.y + 11);
    c.moveTo(m.x + 11, m.y - 11); c.lineTo(m.x - 11, m.y + 11);
    c.stroke();
  }
  // particles + floaters (drawn on both panels: one shared scene space)
  for (const p of G.particles) {
    c.fillStyle = p.col;
    c.beginPath(); c.arc(p.x, p.y, 3.2, 0, 7); c.fill();
  }
  for (const f of G.floaters) {
    c.font = "800 21px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle";
    c.lineWidth = 4; c.strokeStyle = "rgba(20,30,40,.75)";
    c.strokeText(f.text, f.x, f.y);
    c.fillStyle = "#ffd97a"; c.fillText(f.text, f.x, f.y);
  }
  // mirrored crosshair
  if (G.state === "play" && G.cross.show) {
    const { x, y } = G.cross;
    c.strokeStyle = "rgba(255,255,255,.95)"; c.lineWidth = 4.5;
    c.beginPath(); c.arc(x, y, 17, 0, 7); c.stroke();
    c.strokeStyle = "#17384a"; c.lineWidth = 2.2;
    c.beginPath(); c.arc(x, y, 17, 0, 7); c.stroke();
    c.lineWidth = 2.6; c.lineCap = "round";
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      c.beginPath();
      c.moveTo(x + dx * 20, y + dy * 20); c.lineTo(x + dx * 27, y + dy * 27);
      c.stroke();
    }
    c.fillStyle = "#e4572e"; c.beginPath(); c.arc(x, y, 2.6, 0, 7); c.fill();
  }
  c.restore();
  // frame + label chip
  c.strokeStyle = "rgba(255,240,210,.85)"; c.lineWidth = 3;
  c.beginPath(); c.roundRect(px, PANEL_Y, SW, SH, 10); c.stroke();
  rr(px + 10, PANEL_Y + 10, 104, 24, 12, "rgba(18,32,46,.78)");
  tx(label, px + 62, PANEL_Y + 23, 13, "#ffe9bb", "center", 700, "Verdana, sans-serif");
}

function drawHUD() {
  tx("TWIN TIDES", 16, 24, 27, "#ffe9bb", "left", 800);
  tx(`${level().name} — ${level().sub}`, 16, 48, 14.5, "#bcd3e2", "left", 400, "Verdana, sans-serif");
  // centre counter: big remaining + found dots
  const left = remaining();
  rr(500, 6, 280, 50, 12, "rgba(255,240,210,.10)");
  tx(left === 0 ? "ALL FOUND!" : `${left} ALMOST${left === 1 ? "" : "S"} LEFT`,
     640, 22, 21, left === 0 ? "#9be7c4" : "#ffffff", "center", 800, "Verdana, sans-serif");
  for (let i = 0; i < level().diffs.length; i++) {
    const x = 640 + (i - (level().diffs.length - 1) / 2) * 19;
    c.fillStyle = G.found.has(i) ? "#2e9d5c" : "rgba(255,255,255,.28)";
    c.beginPath(); c.arc(x, 44, 6.5, 0, 7); c.fill();
    if (G.found.has(i)) tx("✓", x, 45, 9, "#fff");
  }
  // right stats
  tx(`SCORE ${G.score}`, 1264, 20, 20, "#ffd97a", "right", 800, "Verdana, sans-serif");
  const urgent = G.timeLeft <= 30 && G.state === "play";
  tx(`⏱ ${fmtTime(Math.max(0, G.timeLeft))}`, 1096, 44, 19, urgent ? "#ff8fa3" : "#ffffff", "right", 800, "Verdana, sans-serif");
  // timer bar
  rr(824, 38, 180, 9, 4.5, "rgba(255,255,255,.18)");
  rr(824, 38, 180 * Math.max(0, G.timeLeft / LEVEL_TIME), 9, 4.5, urgent ? "#ff5d73" : "#2ec4b6");
  tx(G.streak >= 2 ? `STREAK ×${G.streak} 🔥` : `mistakes ${G.mistakes}`,
     1264, 44, 15, G.streak >= 2 ? "#ffb35c" : "#bcd3e2", "right", 700, "Verdana, sans-serif");
  tx(`scene ${G.level + 1} of ${LEVELS.length}`, 824, 20, 14, "#bcd3e2", "left", 400, "Verdana, sans-serif");
}

function drawFooter() {
  tx("Click either picture · arrows + Enter · H hint · P pause · ? help",
     16, 467, 13.5, "#9fb8c9", "left", 400, "Verdana, sans-serif");
  if (G.message && G.state === "play")
    tx(G.message, 725, 467, 14.5, "#ffe9bb", "center", 700, "Verdana, sans-serif");
  for (const b of BUTTONS) {
    const w = b.id === "mute" ? 72 : 92;
    rr(b.x, BTN_Y, w, BTN_H, 10, "rgba(255,240,210,.13)");
    c.strokeStyle = "rgba(255,240,210,.35)"; c.lineWidth = 1.4;
    c.beginPath(); c.roundRect(b.x, BTN_Y, w, BTN_H, 10); c.stroke();
    tx(b.label(), b.x + w / 2, BTN_Y + 11, 12.5, "#ffe9bb", "center", 700, "Verdana, sans-serif");
  }
}

function card(w, h) {
  const x = (W - w) / 2, y = (H - h) / 2 + 14;
  c.fillStyle = "rgba(10,20,32,.30)"; c.fillRect(0, 0, W, H);
  rr(x, y, w, h, 18, "rgba(20,38,56,.94)");
  c.strokeStyle = "rgba(255,233,187,.7)"; c.lineWidth = 2.5;
  c.beginPath(); c.roundRect(x, y, w, h, 18); c.stroke();
  return [x, y];
}

function drawOverlay() {
  if (G.state === "title") {
    const [x, y] = card(640, 330);
    tx("TWIN TIDES", W / 2, y + 52, 54, "#ffe9bb", "center", 800);
    tx("the harbour · the night market · the glasshouse of almosts", W / 2, y + 92, 16.5, "#bcd3e2", "center", 400);
    tx("Two pictures, almost the same. Twelve almosts hide in each pair —", W / 2, y + 128, 17, "#ffffff", "center", 400, "Verdana, sans-serif");
    tx("a sign rewritten, a cat gone grey, a moon in a different mood.", W / 2, y + 152, 17, "#ffffff", "center", 400, "Verdana, sans-serif");
    tx("Click either picture to ring a difference. Streaks multiply your score;", W / 2, y + 186, 15, "#d7e6f0", "center", 400, "Verdana, sans-serif");
    tx("wrong guesses cost 5 seconds. Hints sparkle, for a price.", W / 2, y + 208, 15, "#d7e6f0", "center", 400, "Verdana, sans-serif");
    LEVELS.forEach((L, i) => {
      const bx = x + 52 + i * 186;
      rr(bx, y + 232, 172, 44, 10, i === G.level ? "rgba(255,217,122,.28)" : "rgba(255,255,255,.08)");
      tx(`${i + 1} · ${["Harbour", "Night Market", "Glasshouse"][i]}`, bx + 86, y + 255, 15.5,
         i === G.level ? "#ffd97a" : "#d7e6f0", "center", 700, "Verdana, sans-serif");
    });
    tx("Press Enter or click to begin", W / 2, y + 306, 18, "#9be7c4", "center", 800, "Verdana, sans-serif");
  } else if (G.state === "help") {
    const [, y] = card(620, 300);
    tx("HOW TO PLAY", W / 2, y + 44, 32, "#ffe9bb", "center", 800);
    const lines = [
      "Find the 12 differences between the two pictures before time runs out.",
      "Click a difference on EITHER picture — rings appear on both.",
      "Keyboard: arrows / WASD steer the mirrored crosshair, Enter guesses.",
      "Found in a row? Your streak multiplies every score. Wrong click: −5s, −40.",
      "H or ✦ HINT: a sparkle betrays one almost (−75, three per scene).",
      "P pause · M mute · R restart scene · 1–3 choose scene on the title.",
      "Clear all three scenes — harbour, night market, glasshouse — for the",
      "full tide. Stars reward few mistakes and few hints.",
    ];
    lines.forEach((s, i) => tx(s, W / 2, y + 92 + i * 26, 15.5, "#e6f0f7", "center", 400, "Verdana, sans-serif"));
    tx("Click or press ? to return", W / 2, y + 272, 15, "#9be7c4", "center", 700, "Verdana, sans-serif");
  } else if (G.state === "pause") {
    const [, y] = card(440, 190);
    tx("PAUSED", W / 2, y + 56, 40, "#ffe9bb", "center", 800);
    tx(`${remaining()} almosts still hiding · ${fmtTime(G.timeLeft)} on the clock`,
       W / 2, y + 102, 16, "#d7e6f0", "center", 400, "Verdana, sans-serif");
    tx("Press P or click to resume", W / 2, y + 144, 16, "#9be7c4", "center", 700, "Verdana, sans-serif");
  } else if (G.state === "clear") {
    const last = G.level === LEVELS.length - 1;
    const [, y] = card(560, 292);
    tx(last ? "THE FULL TIDE!" : "SCENE COMPLETE!", W / 2, y + 48, 38, "#ffe9bb", "center", 800);
    tx(last ? "Every almost in the glasshouse, found." : `${level().name} — every almost found.`,
       W / 2, y + 86, 16.5, "#d7e6f0", "center", 400, "Verdana, sans-serif");
    const st = stars();
    tx("★★★".slice(0, st) + "☆☆☆".slice(0, 3 - st), W / 2, y + 128, 44, "#ffd97a");
    tx(`score ${G.score}   ·   time left ${fmtTime(G.timeLeft)}   ·   mistakes ${G.mistakes}   ·   best streak ×${G.bestStreak}`,
       W / 2, y + 172, 16, "#ffffff", "center", 700, "Verdana, sans-serif");
    tx(last ? `All ${G.totalFound} almosts across three scenes. The pictures agree again.`
            : `Next: ${LEVELS[G.level + 1].name}.`,
       W / 2, y + 204, 15.5, "#bcd3e2", "center", 400, "Verdana, sans-serif");
    tx(last ? "Press Enter to return to the title" : "Press Enter for the next scene",
       W / 2, y + 250, 17, "#9be7c4", "center", 800, "Verdana, sans-serif");
  } else if (G.state === "over") {
    const [, y] = card(520, 250);
    tx("THE TIDE WENT OUT", W / 2, y + 52, 36, "#ff8fa3", "center", 800);
    tx(`${remaining()} almost${remaining() === 1 ? "" : "s"} still hiding in ${level().name}.`,
       W / 2, y + 98, 16.5, "#d7e6f0", "center", 400, "Verdana, sans-serif");
    tx(`score ${G.score} · found ${G.found.size} of ${level().diffs.length} · mistakes ${G.mistakes}`,
       W / 2, y + 134, 16, "#ffffff", "center", 700, "Verdana, sans-serif");
    tx("Press Enter to try this scene again", W / 2, y + 190, 17, "#9be7c4", "center", 800, "Verdana, sans-serif");
  }
}

function render() {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#1d3d56"); g.addColorStop(1, "#122636");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.save();
  if (G.t < G.shakeUntil) c.translate(Math.sin(G.t * 90) * 3, 0);
  drawPanel(PANEL_L, false, "ORIGINAL");
  drawPanel(PANEL_R, true, "ALMOST");
  c.restore();
  drawHUD();
  drawFooter();
  drawOverlay();
}

// --- loop ----------------------------------------------------------------------
let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  if (!SHOT) {
    G.t += dt;
    if (G.state === "play") {
      G.timeLeft -= dt;
      const sec = Math.ceil(G.timeLeft);
      if (sec !== G.lastTickSec) {
        G.lastTickSec = sec;
        if (sec <= 10 && sec > 0) sfx.tick();
      }
      if (G.timeLeft <= 0) {
        G.timeLeft = 0; G.state = "over";
        G.message = "Time up.";
        announce(`Time up. ${remaining()} almosts remained.`);
        sfx.over();
      }
    }
    for (const p of G.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 130 * dt; }
    G.particles = G.particles.filter((p) => G.t < p.until);
    for (const f of G.floaters) f.y -= 26 * dt;
    G.floaters = G.floaters.filter((f) => G.t < f.until);
    G.marks = G.marks.filter((m) => G.t < m.until);
    if (G.hintIdx >= 0 && G.t >= G.hintUntil) G.hintIdx = -1;
  }
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
announce("Twin Tides. Press Enter to begin finding differences.");
