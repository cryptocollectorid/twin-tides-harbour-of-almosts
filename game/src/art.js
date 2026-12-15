// art.js — every picture in TWIN TIDES is painted here, procedurally, on
// canvas. Each scene is drawn twice: once plain (left) and once with its
// twelve "almosts" applied (right, variant=true). The difference list for a
// scene names where each almost lives, so the game can ring it when found.
// Scene space is 612x392; the caller translates to each panel.

const SW = 612, SH = 392;

// Deterministic scatter (stars, waves, leaves) so both panels — and every
// screenshot — agree pixel for pixel.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const scatter = (seed, n, x0, y0, x1, y1) => {
  const r = rng(seed), out = [];
  for (let i = 0; i < n; i++) out.push([x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), r()]);
  return out;
};

// --- tiny paint kit ---------------------------------------------------------
const R = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const RR = (c, x, y, w, h, r, f) => {
  c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill();
};
const C = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const E = (c, x, y, rx, ry, f, rot = 0) => {
  c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, 7); c.fill();
};
const TRI = (c, x1, y1, x2, y2, x3, y3, f) => {
  c.fillStyle = f; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.lineTo(x3, y3); c.closePath(); c.fill();
};
const LN = (c, x1, y1, x2, y2, w, f) => {
  c.strokeStyle = f; c.lineWidth = w; c.lineCap = "round";
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
};
const TX = (c, s, x, y, size, f, align = "center", weight = 700) => {
  c.fillStyle = f; c.textAlign = align; c.textBaseline = "middle";
  c.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  c.fillText(s, x, y);
};
const grad = (c, y0, y1, stops) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [p, col] of stops) g.addColorStop(p, col);
  return g;
};
function cloud(c, x, y, s, f) {
  E(c, x, y, 34 * s, 13 * s, f); E(c, x - 22 * s, y + 4 * s, 22 * s, 10 * s, f);
  E(c, x + 24 * s, y + 4 * s, 24 * s, 11 * s, f); E(c, x + 2 * s, y - 8 * s, 20 * s, 12 * s, f);
}
function gull(c, x, y, s, f) {
  c.strokeStyle = f; c.lineWidth = 2.4 * s; c.lineCap = "round";
  c.beginPath(); c.arc(x - 8 * s, y, 8 * s, Math.PI * 1.15, Math.PI * 1.95); c.stroke();
  c.beginPath(); c.arc(x + 8 * s, y, 8 * s, Math.PI * 1.05, Math.PI * 1.85); c.stroke();
}
function cat(c, x, y, s, body, stripe) {
  E(c, x, y, 17 * s, 11 * s, body);                       // loaf body
  C(c, x + 14 * s, y - 9 * s, 9 * s, body);               // head
  TRI(c, x + 7 * s, y - 15 * s, x + 9 * s, y - 23 * s, x + 13 * s, y - 16 * s, body);
  TRI(c, x + 16 * s, y - 16 * s, x + 20 * s, y - 23 * s, x + 21 * s, y - 14 * s, body);
  c.strokeStyle = body; c.lineWidth = 4.5 * s; c.lineCap = "round";
  c.beginPath(); c.arc(x - 18 * s, y - 2 * s, 9 * s, Math.PI * 0.9, Math.PI * 1.9); c.stroke();
  for (let i = -1; i < 2; i++) LN(c, x + i * 8 * s, y - 10 * s, x + i * 8 * s, y - 3 * s, 2.4 * s, stripe);
  LN(c, x + 10 * s, y - 10 * s, x + 13 * s, y - 10 * s, 1.8 * s, "#2b2118"); // closed eye
  LN(c, x + 17 * s, y - 10 * s, x + 20 * s, y - 10 * s, 1.8 * s, "#2b2118");
  C(c, x + 15 * s, y - 6 * s, 1.6 * s, "#e58aa5");
}
function lantern(c, x, y, s, body, cap = "#5b3a29") {
  LN(c, x, y - 16 * s, x, y - 8 * s, 2, "#3a2c22");
  E(c, x, y, 11 * s, 13 * s, body);
  c.strokeStyle = "rgba(90,40,20,.35)"; c.lineWidth = 1.4;
  for (const k of [-0.55, 0, 0.55]) {
    c.beginPath(); c.ellipse(x, y, Math.abs(k) * 11 * s + 1, 13 * s, 0, 0, 7); c.stroke();
  }
  R(c, x - 5 * s, y - 15 * s, 10 * s, 4 * s, cap);
  R(c, x - 5 * s, y + 11 * s, 10 * s, 4 * s, cap);
  LN(c, x, y + 15 * s, x, y + 22 * s, 2, "#c0392b");
  C(c, x, y, 4.5 * s, "rgba(255,240,190,.85)");
}
function crate(c, x, y, w, h, f = "#a9743f") {
  R(c, x, y, w, h, f);
  c.strokeStyle = "rgba(70,40,15,.55)"; c.lineWidth = 2; c.strokeRect(x + 1, y + 1, w - 2, h - 2);
  LN(c, x, y, x + w, y + h, 2, "rgba(70,40,15,.4)");
  LN(c, x + w, y, x, y + h, 2, "rgba(70,40,15,.4)");
}
function barrel(c, x, y, w, h, f = "#8a5a33") {
  RR(c, x, y, w, h, 7, f);
  R(c, x - 1, y + h * 0.22, w + 2, 4, "#5e3d20");
  R(c, x - 1, y + h * 0.68, w + 2, 4, "#5e3d20");
  E(c, x + w / 2, y + 2, w / 2, 4, "#b98a55");
}
function bunting(c, x0, y0, x1, y1, sag, cols, flipAt = -1, flipCol = "#fff") {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * sag]);
  }
  c.strokeStyle = "rgba(40,30,20,.7)"; c.lineWidth = 2;
  c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, idx = Math.min(24, Math.floor(t * 24));
    const [x, y] = pts[idx];
    TRI(c, x - 9, y, x + 9, y, x, y + 17, i === flipAt ? flipCol : cols[i % cols.length]);
  }
  return pts[Math.floor(24 * ((flipAt + 0.5) / n))] || pts[12];
}
function leaf(c, x, y, len, ang, f) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = f; c.beginPath();
  c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -len * 0.28, len, 0);
  c.quadraticCurveTo(len * 0.5, len * 0.28, 0, 0); c.fill();
  LN(c, 2, 0, len - 3, 0, 1.6, "rgba(20,60,30,.45)");
  c.restore();
}

// ===========================================================================
// LEVEL 1 — Harbour of Almosts at dawn
// ===========================================================================
const HARBOUR_DIFFS = [
  { x: 522, y: 62, r: 34, label: "the sun changed its coat" },
  { x: 62, y: 150, r: 30, label: "the lighthouse stripes" },
  { x: 62, y: 96, r: 26, label: "the lighthouse lamp" },
  { x: 228, y: 216, r: 36, label: "the big sail's stripe" },
  { x: 472, y: 196, r: 24, label: "the little boat's flag" },
  { x: 342, y: 206, r: 22, label: "a harbour window" },
  { x: 556, y: 316, r: 30, label: "the pier sign" },
  { x: 94, y: 282, r: 30, label: "the harbour cat" },
  { x: 352, y: 146, r: 24, label: "one dock lantern" },
  { x: 392, y: 52, r: 24, label: "an extra gull" },
  { x: 402, y: 300, r: 24, label: "the mooring buoy" },
  { x: 452, y: 128, r: 28, label: "the crane's crate" },
];
function harbour(c, v, t) {
  const d = (i) => v; // variant applies every almost; index kept for clarity
  R(c, 0, 0, SW, SH, grad(c, 0, 260, [[0, "#7fb6d9"], [0.55, "#cfe3d8"], [1, "#f7d9a8"]]));
  // sun (diff 0: gold -> rose, rays gone)
  if (!d(0)) {
    c.strokeStyle = "rgba(255,190,80,.8)"; c.lineWidth = 4; c.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.2;
      LN(c, 522 + Math.cos(a) * 40, 62 + Math.sin(a) * 40,
            522 + Math.cos(a) * 52, 62 + Math.sin(a) * 52, 4, "rgba(255,190,80,.85)");
    }
  }
  C(c, 522, 62, 31, d(0) ? "#ef8fa8" : "#ffcf5e");
  C(c, 522, 62, 24, d(0) ? "#f6b3c4" : "#ffe29a");
  cloud(c, 150, 48, 1, "rgba(255,252,245,.92)");
  cloud(c, 330, 34, 0.75, "rgba(255,252,245,.85)");
  cloud(c, 452, 96, 0.6, "rgba(255,244,230,.8)");
  cloud(c, 96, 96, 0.55, "rgba(255,252,245,.75)");
  // gulls (diff 9: one extra)
  gull(c, 250, 66, 1, "#33566b"); gull(c, 292, 84, 0.8, "#33566b");
  gull(c, 196, 92, 0.7, "#4a7189");
  if (d(9)) gull(c, 392, 52, 1.05, "#33566b");
  // far hills + headland
  c.fillStyle = "#8fb8a4"; c.beginPath();
  c.moveTo(0, 238); c.quadraticCurveTo(120, 178, 260, 224);
  c.quadraticCurveTo(420, 268, SW, 216); c.lineTo(SW, 260); c.lineTo(0, 260); c.fill();
  c.fillStyle = "#6f9d86"; c.beginPath();
  c.moveTo(0, 252); c.quadraticCurveTo(180, 210, 360, 244);
  c.quadraticCurveTo(500, 266, SW, 240); c.lineTo(SW, 268); c.lineTo(0, 268); c.fill();
  // lighthouse (diff 1 stripes, diff 2 lamp+beam)
  const stripe = d(1) ? "#2a9d8f" : "#d64545";
  TRI(c, 38, 252, 86, 252, 76, 118, "#f4ead8");
  c.save(); c.beginPath(); c.moveTo(38, 252); c.lineTo(86, 252); c.lineTo(76, 118); c.lineTo(48, 118); c.closePath(); c.clip();
  R(c, 34, 138, 58, 24, stripe); R(c, 34, 188, 58, 26, stripe); R(c, 34, 232, 58, 22, stripe);
  c.restore();
  R(c, 44, 108, 36, 12, "#37424e");                       // gallery
  R(c, 50, 84, 24, 24, d(2) ? "#ffe9a3" : "#5b7183");    // lamp room
  if (d(2)) {
    c.fillStyle = "rgba(255,233,163,.4)"; c.beginPath();
    c.moveTo(74, 92); c.lineTo(196, 66); c.lineTo(196, 118); c.closePath(); c.fill();
    C(c, 62, 96, 7, "#fff3c4");
  }
  TRI(c, 46, 84, 78, 84, 62, 62, "#37424e");
  RR(c, 55, 214, 14, 24, 6, "#37424e");
  E(c, 62, 256, 44, 9, "#7c8b93");
  // harbour houses
  const houses = [
    [118, 196, 52, 58, "#f2c894", "#b5542f"], [176, 184, 58, 70, "#f7e3c3", "#8c4a3a"],
    [240, 198, 50, 56, "#e8b4a0", "#a03d2d"], [296, 188, 56, 66, "#f2d5a7", "#7a4a63"],
    [358, 200, 48, 54, "#cfe0d4", "#4f7263"],
  ];
  houses.forEach(([x, y, w, h, wall, roof], hi) => {
    R(c, x, y, w, h, wall);
    TRI(c, x - 5, y + 2, x + w + 5, y + 2, x + w / 2, y - 24, roof);
    R(c, x + w - 16, y - 18, 9, 16, "#9a8a7a");
    for (let wy = 0; wy < 2; wy++) for (let wx = 0; wx < 2; wx++) {
      const lit = (hi + wx + wy) % 3 === 0;
      let f = lit ? "#ffd97a" : "#7fa8bd";
      if (hi === 3 && wx === 1 && wy === 0) f = d(5) ? "#ffd97a" : "#476b7d"; // diff 5
      RR(c, x + 8 + wx * (w - 24), y + 10 + wy * 26, 13, 16, 2, f);
      LN(c, x + 14.5 + wx * (w - 24), y + 10 + wy * 26, x + 14.5 + wx * (w - 24), y + 26 + wy * 26, 1.6, "rgba(60,40,20,.5)");
    }
    RR(c, x + w / 2 - 7, y + h - 24, 14, 24, 5, "#6b4a2f");
  });
  // crane (diff 11: hanging crate)
  LN(c, 452, 254, 452, 96, 7, "#54626e");
  LN(c, 398, 108, 520, 92, 6, "#54626e");
  LN(c, 452, 96, 516, 92, 2.5, "#37424e");
  LN(c, 452, 96, 404, 106, 2.5, "#37424e");
  R(c, 438, 238, 28, 18, "#37424e");
  if (!d(11)) {
    LN(c, 452, 104, 452, 116, 2.5, "#37424e");
    crate(c, 434, 116, 36, 26, "#c08a4e");
  } else {
    LN(c, 452, 104, 452, 140, 2.5, "#37424e");
    C(c, 452, 144, 4, "#37424e");
  }
  // water
  R(c, 0, 254, SW, SH - 254, grad(c, 254, SH, [[0, "#3d8fa8"], [1, "#1f5f7a"]]));
  for (const [x, y, s] of scatter(11, 46, 8, 264, 604, 384)) {
    c.strokeStyle = `rgba(220,245,250,${0.25 + s * 0.4})`; c.lineWidth = 2;
    c.beginPath(); c.arc(x, y, 7 + s * 9, Math.PI * 1.08, Math.PI * 1.62); c.stroke();
  }
  E(c, 522, 272, 30, 5, "rgba(255,210,110,.5)");
  E(c, 522, 288, 20, 4, "rgba(255,210,110,.35)");
  // big boat (diff 3: sail stripe)
  const bob = Math.sin(t * 1.4) * 2;
  c.save(); c.translate(0, bob);
  TRI(c, 212, 168, 212, 258, 268, 258, "#fdf6e9");                    // main sail
  if (!d(3)) { c.save(); c.beginPath(); c.moveTo(212, 168); c.lineTo(212, 258); c.lineTo(268, 258); c.closePath(); c.clip(); R(c, 206, 208, 70, 15, "#d64545"); c.restore(); }
  TRI(c, 204, 182, 204, 258, 162, 258, "#f3e2c2");                    // jib
  LN(c, 208, 162, 208, 272, 5, "#6b4a2f");
  TRI(c, 208, 162, 232, 170, 208, 178, "#2a9d8f");
  c.fillStyle = "#8c4a3a"; c.beginPath();
  c.moveTo(146, 262); c.lineTo(282, 262); c.lineTo(262, 288); c.lineTo(168, 288); c.closePath(); c.fill();
  R(c, 146, 262, 136, 7, "#5e3d20");
  for (let i = 0; i < 4; i++) C(c, 182 + i * 24, 276, 5, "#ffd97a");
  E(c, 214, 294, 62, 5, "rgba(255,255,255,.35)");
  c.restore();
  // little boat (diff 4: flag colour)
  const bob2 = Math.sin(t * 1.4 + 2) * 2;
  c.save(); c.translate(0, bob2);
  TRI(c, 472, 196, 472, 262, 512, 262, "#fdf6e9");
  TRI(c, 464, 210, 464, 262, 432, 262, "#f3e2c2");
  LN(c, 468, 190, 468, 274, 4.5, "#6b4a2f");
  TRI(c, 468, 190, 492, 197, 468, 205, d(4) ? "#7b5ea7" : "#e9c46a");
  c.fillStyle = "#2a6f77"; c.beginPath();
  c.moveTo(424, 266); c.lineTo(524, 266); c.lineTo(506, 288); c.lineTo(442, 288); c.closePath(); c.fill();
  R(c, 424, 266, 100, 6, "#17424a");
  E(c, 474, 294, 46, 4.5, "rgba(255,255,255,.3)");
  c.restore();
  // buoy (diff 10)
  E(c, 402, 312, 17, 4.5, "rgba(255,255,255,.4)");
  TRI(c, 388, 308, 416, 308, 402, 282, d(10) ? "#2a9d8f" : "#e4572e");
  R(c, 393, 296, 18, 6, "#fdf6e9");
  C(c, 402, 280, 4, "#37424e");
  // dock foreground
  R(c, 0, 338, SW, 54, "#8a6544");
  for (let i = 0; i < 12; i++) LN(c, i * 52, 338, i * 52, 392, 2.5, "rgba(60,38,18,.5)");
  LN(c, 0, 356, SW, 356, 2, "rgba(60,38,18,.35)");
  LN(c, 0, 374, SW, 374, 2, "rgba(60,38,18,.35)");
  R(c, 0, 338, SW, 6, "#6e4f33");
  // lantern string over dock (diff 8: one lantern teal)
  bunting(c, 86, 120, 452, 100, 30, ["#d64545", "#e9c46a", "#2a9d8f", "#f4a261"]);
  [140, 240, 352, 420].forEach((x, i) => {
    const u = (x - 86) / 366;
    const y = 120 - 20 * u + Math.sin(u * Math.PI) * 30 - 2;
    lantern(c, x, y + 18, 0.95, i === 2 && d(8) ? "#2ec4b6" : ["#e4572e", "#e9c46a", "#e4572e", "#f4a261"][i]);
  });
  // crates, barrels, cat (diff 7: ginger -> grey)
  crate(c, 56, 318, 52, 34); crate(c, 66, 290, 40, 30, "#bd854c");
  cat(c, 92, 284, 1.05, d(7) ? "#8d99ae" : "#e08a3c", d(7) ? "#5b6779" : "#b35f1e");
  barrel(c, 122, 312, 30, 40); barrel(c, 154, 320, 26, 32, "#7a4f2a");
  crate(c, 196, 326, 44, 28, "#bd854c");
  for (let i = 0; i < 5; i++) E(c, 206 + i * 8, 324, 6, 4, "#bcd8e2"); // fish on crate
  // rope coil + buckets + bollards
  c.strokeStyle = "#c9a86a"; c.lineWidth = 4;
  c.beginPath(); c.ellipse(286, 362, 22, 8, 0, 0, 7); c.stroke();
  c.beginPath(); c.ellipse(286, 358, 15, 6, 0, 0, 7); c.stroke();
  c.fillStyle="#54626e"; c.beginPath(); c.moveTo(322,344); c.lineTo(346,344); c.lineTo(342,368); c.lineTo(326,368); c.closePath(); c.fill(); c.fillStyle="#d64545"; c.beginPath(); c.moveTo(350,348); c.lineTo(370,348); c.lineTo(367,368); c.lineTo(353,368); c.closePath(); c.fill();
  [24, 420, 596].forEach((x) => { RR(c, x - 7, 322, 14, 22, 4, "#37424e"); E(c, x, 322, 9, 4, "#54626e"); });
  // pier sign (diff 6: PIER 9 -> PIER 8)
  LN(c, 556, 392, 556, 330, 6, "#5e3d20");
  RR(c, 518, 296, 76, 40, 6, "#fdf6e9");
  c.strokeStyle = "#8c4a3a"; c.lineWidth = 3; c.strokeRect(521, 299, 70, 34);
  TX(c, d(6) ? "PIER 8" : "PIER 9", 556, 311, 19, "#8c4a3a");
  TX(c, "· almosts ·", 556, 328, 11, "#8a7a63", "center", 400);
  // gulls on posts
  LN(c, 512, 392, 512, 352, 5, "#5e3d20");
  E(c, 512, 344, 11, 7, "#fdf6e9"); C(c, 521, 338, 5.5, "#fdf6e9");
  TRI(c, 526, 338, 534, 340, 526, 342, "#f4a261"); C(c, 522, 337, 1.4, "#222");
}

// ===========================================================================
// LEVEL 2 — The Night Market of Almosts
// ===========================================================================
const MARKET_DIFFS = [
  { x: 540, y: 56, r: 32, label: "the moon's mood" },
  { x: 456, y: 106, r: 24, label: "one string-light bulb" },
  { x: 104, y: 150, r: 34, label: "the first awning" },
  { x: 306, y: 168, r: 30, label: "the tea-stall sign" },
  { x: 500, y: 140, r: 26, label: "a hanging lantern" },
  { x: 74, y: 266, r: 30, label: "the fruit pile" },
  { x: 272, y: 262, r: 24, label: "a pickle jar's lid" },
  { x: 392, y: 342, r: 30, label: "the market cat" },
  { x: 180, y: 124, r: 24, label: "one bunting flag" },
  { x: 452, y: 272, r: 26, label: "the stack of bowls" },
  { x: 330, y: 212, r: 26, label: "the vendor's hat" },
  { x: 556, y: 322, r: 26, label: "the potted flower" },
];
function stall(c, x, w, awnA, awnB, sign, signCol) {
  LN(c, x + 6, 330, x + 6, 168, 6, "#4a3220");
  LN(c, x + w - 6, 330, x + w - 6, 168, 6, "#4a3220");
  // striped awning with scalloped edge
  for (let i = 0; i < 8; i++) {
    const sx = x - 8 + i * ((w + 16) / 8);
    R(c, sx, 132, (w + 16) / 8 + 1, 34, i % 2 ? awnB : awnA);
    C(c, sx + (w + 16) / 16, 166, (w + 16) / 16, i % 2 ? awnB : awnA);
  }
  RR(c, x + w / 2 - 42, 152, 84, 30, 5, "#2b2118");
  c.strokeStyle = signCol; c.lineWidth = 2.5; c.strokeRect(x + w / 2 - 39, 155, 78, 24);
  TX(c, sign, x + w / 2, 168, 17, signCol);
  R(c, x - 4, 288, w + 8, 14, "#6e4f33");                 // counter
  R(c, x - 4, 302, w + 8, 34, "#54391f");
  for (let i = 0; i < 5; i++) LN(c, x + 8 + i * (w / 4.4), 302, x + 8 + i * (w / 4.4), 336, 2, "rgba(0,0,0,.3)");
}
function market(c, v, t) {
  const d = () => v;
  R(c, 0, 0, SW, SH, grad(c, 0, SH, [[0, "#1b2340"], [0.55, "#2c2a52"], [1, "#43304e"]]));
  for (const [x, y, s] of scatter(23, 90, 4, 4, 608, 170))
    C(c, x, y, 0.8 + s * 1.6, `rgba(255,246,214,${0.35 + s * 0.6})`);
  // moon (diff 0: full gold -> crescent silver)
  C(c, 540, 56, 27, d() ? "#e8ecf4" : "#ffd97a");
  if (d()) C(c, 554, 48, 23, "#232a4a");
  else { C(c, 530, 48, 5, "rgba(210,160,60,.5)"); C(c, 550, 66, 4, "rgba(210,160,60,.5)"); }
  C(c, 540, 56, 40, "rgba(255,240,190,.10)");
  // rooftops
  c.fillStyle = "#171d33";
  [[0, 120, 120], [110, 96, 130], [230, 116, 120], [340, 92, 140], [470, 112, 142]].forEach(([x, y, w]) => {
    R(c, x, y, w, 90, "#171d33");
    TRI(c, x - 6, y, x + w + 6, y, x + w / 2, y - 30, "#121830");
  });
  for (const [x, y, s] of scatter(31, 26, 10, 104, 600, 168))
    if (s > 0.35) R(c, x, y, 7, 9, s > 0.75 ? "#ffd97a" : "#3d4a75");
  // string lights (diff 1: centre bulb colour)
  const wire = (x0, y0, x1, y1, sag, flip) => {
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const u = i / 30;
      pts.push([x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sag]);
    }
    c.strokeStyle = "rgba(10,10,20,.8)"; c.lineWidth = 2;
    c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
    const cols = ["#ffd97a", "#ff9e7a", "#9be7c4", "#ffd97a", "#f6b3c4"];
    for (let i = 0; i < 11; i++) {
      const [x, y] = pts[Math.floor(((i + 0.5) / 11) * 30)];
      const col = flip && i === 5 ? "#6ee7ff" : cols[i % cols.length];
      C(c, x, y + 8, 9, "rgba(255,220,150,.18)");
      LN(c, x, y, x, y + 4, 2, "#111");
      C(c, x, y + 9, 4.6, col);
    }
  };
  wire(6, 64, 306, 56, 34, false);
  wire(306, 56, 606, 70, 34, d());
  // bunting (diff 8: one flag)
  bunting(c, 30, 96, 330, 88, 26, ["#e4572e", "#e9c46a", "#2a9d8f", "#f6b3c4"], d() ? 4 : -1, "#ffffff");
  // ground
  R(c, 0, 330, SW, 62, "#2e2440");
  for (const [x, y, s] of scatter(41, 40, 6, 338, 606, 388))
    E(c, x, y, 12 + s * 14, 3.5, "rgba(255,220,170,.07)");
  // stalls (diff 2 awning colours, diff 3 sign word)
  stall(c, 24, 160, d() ? "#2a9d8f" : "#c0392b", "#fdf6e9", "FRUIT", "#ffd97a");
  stall(c, 226, 160, "#7b5ea7", "#fdf6e9", d() ? "TEAS" : "TEA", "#9be7c4");
  stall(c, 428, 160, "#e07a2f", "#fdf6e9", "NOODLE", "#ffb3a0");
  // fruit stall goods (diff 5: oranges -> green apples)
  const fruit = (cx, cy, col, hi) => {
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++)
      C(c, cx + (i - (3 - row) / 2) * 17, cy - row * 13, 9, (i + row) % 2 ? col : hi);
    leaf(c, cx, cy - 34, 16, -0.7, "#3f9d5c");
  };
  fruit(74, 282, d() ? "#7bc950" : "#f08c2e", d() ? "#a4dd7e" : "#ffb35c");
  fruit(140, 282, "#c0392b", "#e4572e");
  crate(c, 36, 300, 52, 30, "#7a4f2a"); crate(c, 112, 300, 52, 30, "#7a4f2a");
  // tea stall: jars (diff 6 lid), teapot, steam
  [238, 262, 286].forEach((x, i) => {
    RR(c, x, 252, 20, 36, 5, ["#b8d8c9", "#e8c9a0", "#c9b8e0"][i]);
    R(c, x - 1, 246, 22, 8, i === 1 && d() ? "#6ee7ff" : "#8c4a3a");
    C(c, x + 10, 270, 6, "rgba(255,255,255,.45)");
  });
  E(c, 338, 276, 17, 12, "#37424e"); C(c, 338, 262, 5, "#37424e");
  TRI(c, 352, 270, 366, 262, 354, 280, "#37424e");
  c.strokeStyle = "rgba(255,255,255,.65)"; c.lineWidth = 2.6; c.lineCap = "round";
  for (const sx of [332, 346]) {
    c.beginPath(); c.moveTo(sx, 254);
    c.bezierCurveTo(sx - 6, 240, sx + 6, 232, sx, 218 + Math.sin(t * 2 + sx) * 2); c.stroke();
  }
  // vendor behind tea stall (diff 10: hat colour)
  C(c, 330, 232, 13, "#e8b48c");
  E(c, 330, 218, 17, 6, d() ? "#2ec4b6" : "#e9c46a");
  RR(c, 320, 200, 20, 16, 5, d() ? "#2ec4b6" : "#e9c46a");
  C(c, 325, 232, 1.8, "#2b2118"); C(c, 335, 232, 1.8, "#2b2118");
  c.strokeStyle = "#2b2118"; c.lineWidth = 2;
  c.beginPath(); c.arc(330, 236, 5, 0.25, Math.PI - 0.25); c.stroke();
  E(c, 318, 238, 4, 2.6, "rgba(240,140,140,.7)"); E(c, 342, 238, 4, 2.6, "rgba(240,140,140,.7)");
  // noodle stall: pot, bowls (diff 9: stack height), chopsticks
  RR(c, 446, 250, 46, 38, 6, "#54626e"); E(c, 469, 250, 23, 6, "#8fa3b0");
  E(c, 469, 248, 17, 4, "#f7d9a8");
  c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 2.6;
  for (const sx of [458, 472, 484]) {
    c.beginPath(); c.moveTo(sx, 238); c.bezierCurveTo(sx - 5, 226, sx + 5, 218, sx, 206); c.stroke();
  }
  const bowls = d() ? 2 : 4;
  for (let i = 0; i < bowls; i++) {
    c.fillStyle = i % 2 ? "#fdf6e9" : "#7fb6d9";
    c.beginPath(); c.arc(452, 284 - i * 9, 15, 0, Math.PI); c.fill();
    R(c, 437, 282 - i * 9, 30, 3, "#c0392b");
  }
  E(c, 540, 280, 20, 9, "#fdf6e9"); E(c, 540, 276, 16, 6, "#f7d9a8");
  LN(c, 548, 274, 566, 252, 2.6, "#8a5a33"); LN(c, 554, 276, 574, 256, 2.6, "#8a5a33");
  for (let i = 0; i < 3; i++) LN(c, 544 + i * 4, 276, 546 + i * 4, 264, 2, "#f7d9a8");
  // hanging lanterns (diff 4: round red -> teal, smaller)
  lantern(c, 196, 150, 1.15, "#e4572e");
  lantern(c, 408, 146, 1.15, "#e9c46a");
  lantern(c, 500, 140, d() ? 0.85 : 1.15, d() ? "#2ec4b6" : "#e4572e");
  lantern(c, 60, 210, 0.9, "#f6b3c4");
  lantern(c, 580, 216, 0.9, "#9be7c4");
  // stools, table, cat (diff 7: cat present -> gone, replaced by basket)
  RR(c, 356, 318, 74, 10, 4, "#6e4f33");
  LN(c, 366, 328, 362, 356, 5, "#54391f"); LN(c, 420, 328, 424, 356, 5, "#54391f");
  E(c, 393, 314, 16, 7, "#fdf6e9"); E(c, 393, 311, 12, 5, "#f7d9a8");
  RR(c, 330, 344, 30, 8, 3, "#c0392b"); RR(c, 436, 344, 30, 8, 3, "#2a9d8f");
  if (!d()) cat(c, 392, 344, 1.1, "#3c3c4c", "#23232e");
  else { crate(c, 372, 330, 42, 26, "#7a4f2a"); for (let i = 0; i < 4; i++) C(c, 382 + i * 9, 328, 6, "#c0392b"); }
  // potted flower (diff 11: pink -> blue blooms)
  TRI(c, 540, 356, 572, 356, 566, 386, "#b5542f"); R(c, 537, 348, 38, 10, "#8c4a3a");
  LN(c, 556, 348, 556, 322, 3.5, "#3f9d5c");
  leaf(c, 556, 338, 20, 2.8, "#3f9d5c"); leaf(c, 556, 332, 18, 0.3, "#4cb06a");
  [[556, 314], [540, 324], [572, 324]].forEach(([x, y]) => {
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      C(c, x + Math.cos(a) * 7, y + Math.sin(a) * 7, 6, d() ? "#6ea8ff" : "#f28bb4");
    }
    C(c, x, y, 4.5, "#ffd97a");
  });
  // crates + sacks foreground
  crate(c, 16, 352, 46, 32, "#7a4f2a"); barrel(c, 196, 348, 28, 38, "#6e4f33");
  E(c, 492, 368, 24, 17, "#c9a86a"); E(c, 492, 352, 12, 7, "#b8945a");
}

// ===========================================================================
// LEVEL 3 — The Glasshouse of Almosts
// ===========================================================================
const GLASS_DIFFS = [
  { x: 306, y: 252, r: 34, label: "the fountain's arc" },
  { x: 118, y: 318, r: 30, label: "the bench cushion" },
  { x: 470, y: 330, r: 28, label: "the watering can" },
  { x: 430, y: 120, r: 26, label: "a butterfly" },
  { x: 196, y: 346, r: 24, label: "one plant pot" },
  { x: 96, y: 150, r: 30, label: "the fern sign" },
  { x: 520, y: 190, r: 26, label: "the glasshouse bird" },
  { x: 252, y: 356, r: 22, label: "the toadstools" },
  { x: 306, y: 96, r: 26, label: "the wall clock" },
  { x: 516, y: 330, r: 28, label: "the sleeping cat" },
  { x: 160, y: 92, r: 26, label: "the hanging blooms" },
  { x: 452, y: 64, r: 28, label: "a cloud through the glass" },
];
function glasshouse(c, v, t) {
  const d = () => v;
  R(c, 0, 0, SW, SH, grad(c, 0, SH, [[0, "#bfe3ef"], [0.5, "#dff0dc"], [1, "#cfe8c8"]]));
  C(c, 84, 56, 26, "#ffe29a"); C(c, 84, 56, 36, "rgba(255,226,154,.35)");
  cloud(c, 240, 52, 0.8, "rgba(255,255,255,.9)");
  if (!d()) cloud(c, 452, 64, 0.85, "rgba(255,255,255,.92)"); // diff 11
  cloud(c, 556, 110, 0.55, "rgba(255,255,255,.8)");
  // distant garden through glass
  c.fillStyle = "#9ccb96"; c.beginPath();
  c.moveTo(0, 300); c.quadraticCurveTo(160, 238, 330, 286);
  c.quadraticCurveTo(480, 322, SW, 276); c.lineTo(SW, SH); c.lineTo(0, SH); c.fill();
  for (const [x, y, s] of scatter(53, 30, 8, 250, 604, 330))
    C(c, x, y, 3 + s * 4, ["#f28bb4", "#ffd97a", "#ffffff", "#c9a0e8"][Math.floor(s * 4) % 4]);
  // glass roof: arcs + mullions
  c.strokeStyle = "rgba(90,130,140,.75)"; c.lineWidth = 5;
  c.beginPath(); c.arc(306, 330, 316, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  c.lineWidth = 3;
  for (const r of [250, 190]) { c.beginPath(); c.arc(306, 330, r, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * (1.08 + i * 0.105);
    LN(c, 306 + Math.cos(a) * 316, 330 + Math.sin(a) * 316,
          306 + Math.cos(a) * 120, 330 + Math.sin(a) * 120, 3, "rgba(90,130,140,.6)");
  }
  LN(c, 14, 210, 14, 392, 6, "rgba(90,130,140,.8)");
  LN(c, 598, 210, 598, 392, 6, "rgba(90,130,140,.8)");
  LN(c, 0, 210, SW, 210, 4, "rgba(90,130,140,.55)");
  // floor tiles
  R(c, 0, 344, SW, 48, "#e8dcc4");
  for (let i = 0; i < 13; i++) LN(c, i * 52, 344, i * 52 - 14, 392, 2, "rgba(150,125,90,.5)");
  LN(c, 0, 366, SW, 366, 2, "rgba(150,125,90,.5)");
  // clock (diff 8: hands move)
  C(c, 306, 96, 24, "#fdf6e9"); c.strokeStyle = "#6b4a2f"; c.lineWidth = 4;
  c.beginPath(); c.arc(306, 96, 24, 0, 7); c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    LN(c, 306 + Math.cos(a) * 18, 96 + Math.sin(a) * 18, 306 + Math.cos(a) * 21, 96 + Math.sin(a) * 21, 2, "#6b4a2f");
  }
  const ha = d() ? -0.5 : -2.2, ma = d() ? 2.6 : 0.9;
  LN(c, 306, 96, 306 + Math.cos(ha) * 12, 96 + Math.sin(ha) * 12, 3.5, "#37424e");
  LN(c, 306, 96, 306 + Math.cos(ma) * 17, 96 + Math.sin(ma) * 17, 2.5, "#37424e");
  C(c, 306, 96, 3, "#c0392b");
  // hanging plants (diff 10: bloom colour)
  const hanger = (x, y, bloom) => {
    LN(c, x, y - 66, x, y - 12, 2.5, "#6b4a2f");
    TRI(c, x - 18, y - 12, x + 18, y - 12, x + 11, y + 12, "#b5542f");
    R(c, x - 19, y - 16, 38, 7, "#8c4a3a");
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.42;
      leaf(c, x, y - 14, 30, a, i % 2 ? "#3f9d5c" : "#57b06e");
    }
    for (const [dx, dy] of [[-14, -26], [0, -34], [14, -26], [-7, -18], [8, -19]])
      C(c, x + dx, y + dy, 5.5, bloom);
    // trailing vines
    c.strokeStyle = "#3f9d5c"; c.lineWidth = 2.4;
    for (const dx of [-14, 12]) {
      c.beginPath(); c.moveTo(x + dx, y + 8);
      c.quadraticCurveTo(x + dx + 6, y + 30, x + dx - 3, y + 48); c.stroke();
      leaf(c, x + dx - 3, y + 46, 13, 2.4, "#57b06e");
    }
  };
  hanger(160, 118, d() ? "#6ea8ff" : "#f28bb4");
  hanger(452, 128, "#ffd97a");
  // fern sign (diff 5: FERNS -> HERBS)
  LN(c, 96, 236, 96, 168, 5, "#6b4a2f");
  RR(c, 52, 130, 88, 40, 6, "#fdf6e9");
  c.strokeStyle = "#3f7d4e"; c.lineWidth = 3; c.strokeRect(55, 133, 82, 34);
  TX(c, d() ? "HERBS" : "FERNS", 96, 146, 18, "#3f7d4e");
  TX(c, "mind the mist", 96, 161, 10.5, "#8a7a63", "center", 400);
  // big monstera left, palm right
  const monstera = (x, y, s) => {
    TRI(c, x - 24 * s, y, x + 24 * s, y, x + 17 * s, y + 34 * s, "#a0522d");
    R(c, x - 26 * s, y - 8 * s, 52 * s, 10 * s, "#8c4a3a");
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.5;
      LN(c, x, y - 6 * s, x + Math.cos(a) * 44 * s, y - 6 * s + Math.sin(a) * 44 * s, 3, "#2e7d46");
      leaf(c, x + Math.cos(a) * 40 * s, y - 6 * s + Math.sin(a) * 40 * s, 44 * s, a, i % 2 ? "#2e9d5c" : "#3fbc6e");
    }
  };
  monstera(56, 318, 1.05);
  const palm = (x, y) => {
    c.strokeStyle = "#8a6544"; c.lineWidth = 9; c.lineCap = "round";
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 8, y - 70, x + 22, y - 118); c.stroke();
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.95 + i * 0.34;
      c.strokeStyle = i % 2 ? "#2e9d5c" : "#3fbc6e"; c.lineWidth = 5;
      c.beginPath(); c.moveTo(x + 22, y - 118);
      c.quadraticCurveTo(x + 22 + Math.cos(a) * 44, y - 118 + Math.sin(a) * 44 - 12,
                         x + 22 + Math.cos(a) * 74, y - 118 + Math.sin(a) * 74 + 16);
      c.stroke();
    }
    TRI(c, x - 22, y, x + 22, y, x + 15, y + 30, "#7b5ea7");
    R(c, x - 24, y - 7, 48, 9, "#5f4785");
  };
  palm(548, 322);
  // bird on palm frond (diff 6: robin -> bluebird / gone colour)
  const bx = 520, by = 190;
  E(c, bx, by, 13, 9, d() ? "#5b8def" : "#a9743f", -0.3);
  C(c, bx + 11, by - 7, 7, d() ? "#5b8def" : "#a9743f");
  E(c, bx + 8, by - 2, 6, 7, d() ? "#dceaff" : "#e4572e", -0.3);
  TRI(c, bx + 17, by - 8, bx + 25, by - 5, bx + 17, by - 3, "#f4a261");
  C(c, bx + 13, by - 8, 1.7, "#1c2733");
  TRI(c, bx - 11, by + 2, bx - 26, by + 10, bx - 10, by + 8, d() ? "#3d6bc4" : "#7a4f2a");
  LN(c, bx, by + 8, bx, by + 15, 2, "#6b4a2f");
  // hedge row, shrubs and flower beds for density
  for (let i = 0; i < 9; i++) E(c, 40 + i * 68, 322, 42, 20, i % 2 ? "#5da86b" : "#4c9459");
  for (const [x, y, s] of scatter(71, 42, 14, 306, 600, 334))
    C(c, x, y, 2.6 + s * 2.6, ["#f28bb4", "#ffd97a", "#ffffff", "#c9a0e8"][Math.floor(s * 4) % 4]);
  const shrub = (x, y, s) => {
    for (let i = 0; i < 8; i++) leaf(c, x, y, 34 * s, -Math.PI / 2 + (i - 3.5) * 0.36, i % 2 ? "#2e9d5c" : "#57b06e");
    C(c, x - 12 * s, y - 18 * s, 5, "#f28bb4"); C(c, x + 13 * s, y - 14 * s, 5, "#ffd97a");
  };
  shrub(214, 330, 1); shrub(398, 330, 1); shrub(306, 338, 0.8);
  leaf(c, 6, 392, 74, -0.9, "#2e7d46"); leaf(c, 6, 392, 58, -0.45, "#3fbc6e");
  leaf(c, 606, 392, 74, Math.PI + 0.9, "#2e7d46"); leaf(c, 606, 392, 58, Math.PI + 0.45, "#3fbc6e");
  // fountain (diff 0: arcs on/off)
  E(c, 306, 316, 74, 15, "#9fb6c4"); E(c, 306, 310, 74, 15, "#c7dbe6");
  E(c, 306, 310, 62, 11, "#7fc4dd");
  R(c, 296, 258, 20, 52, "#9fb6c4");
  E(c, 306, 258, 34, 9, "#c7dbe6"); E(c, 306, 256, 27, 7, "#7fc4dd");
  R(c, 301, 226, 10, 30, "#9fb6c4");
  C(c, 306, 220, 9, "#c7dbe6");
  if (!d()) {
    c.strokeStyle = "rgba(110,190,225,.9)"; c.lineWidth = 3.4; c.lineCap = "round";
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(306, 218);
      c.quadraticCurveTo(306 + s * 34, 226, 306 + s * 30, 254); c.stroke();
      c.beginPath(); c.moveTo(306 + s * 26, 260);
      c.quadraticCurveTo(306 + s * 58, 274, 306 + s * 54, 306); c.stroke();
    }
    for (const [x, y] of [[276, 262], [336, 262], [252, 308], [360, 308], [306, 212]])
      C(c, x, y, 3, "rgba(190,230,250,.95)");
  } else {
    C(c, 306, 212, 4, "#ffd97a"); // a coin of sun where the water was
  }
  for (const [x, y, s] of scatter(67, 14, 248, 302, 366, 318))
    E(c, x, y, 5 + s * 6, 1.8, "rgba(255,255,255,.55)");
  // bench (diff 1: cushion colour)
  RR(c, 62, 306, 112, 16, 7, d() ? "#7b5ea7" : "#e4572e");
  R(c, 58, 322, 120, 9, "#8a6544");
  [70, 104, 138].forEach((x) => R(c, x, 272, 10, 36, "#8a6544"));
  R(c, 58, 268, 120, 10, "#a9743f");
  LN(c, 70, 331, 66, 356, 6, "#5e3d20"); LN(c, 166, 331, 170, 356, 6, "#5e3d20");
  E(c, 140, 300, 15, 9, "#fdf6e9"); TX(c, "✿", 140, 300, 13, "#e4572e"); // cushion flower
  // watering can (diff 2: green -> coral)
  const can = d() ? "#f08080" : "#3f9d5c";
  RR(c, 448, 318, 46, 34, 7, can);
  TRI(c, 448, 330, 416, 306, 424, 300, can);
  E(c, 420, 302, 8, 5, can, -0.6);
  c.strokeStyle = can; c.lineWidth = 6;
  c.beginPath(); c.arc(496, 334, 14, -1.2, 1.2); c.stroke();
  c.beginPath(); c.arc(471, 318, 15, Math.PI, 0); c.stroke();
  C(c, 471, 334, 7, "rgba(255,255,255,.5)");
  // butterflies (diff 3: second butterfly appears / colour)
  const butterfly = (x, y, col, flap) => {
    E(c, x - 9, y - 5, 10, 6.5, col, -0.6 - flap);
    E(c, x + 9, y - 5, 10, 6.5, col, 0.6 + flap);
    E(c, x - 7, y + 6, 7.5, 5, col, 0.5);
    E(c, x + 7, y + 6, 7.5, 5, col, -0.5);
    E(c, x, y, 2.6, 9, "#37424e");
    LN(c, x, y - 8, x - 6, y - 16, 1.8, "#37424e");
    LN(c, x, y - 8, x + 6, y - 16, 1.8, "#37424e");
    C(c, x - 10, y - 6, 2.4, "#fff"); C(c, x + 10, y - 6, 2.4, "#fff");
  };
  butterfly(196, 168, "#f28bb4", Math.sin(t * 6) * 0.25);
  butterfly(430, 120, d() ? "#ffb35c" : "#8ec9ff", Math.sin(t * 6 + 2) * 0.25);
  // pots row (diff 4: one pot striped)
  [168, 196, 224].forEach((x, i) => {
    TRI(c, x - 13, 344, x + 13, 344, x + 9, 368, "#b5542f");
    R(c, x - 14, 337, 28, 8, "#8c4a3a");
    if (i === 1 && d()) { R(c, x - 11, 350, 22, 5, "#fdf6e9"); R(c, x - 10, 359, 20, 5, "#2a9d8f"); }
    for (let k = 0; k < 5; k++) leaf(c, x, 338, 24, -Math.PI / 2 + (k - 2) * 0.45, k % 2 ? "#3f9d5c" : "#57b06e");
    C(c, x, 322, 5, ["#f28bb4", "#ffd97a", "#c9a0e8"][i]);
  });
  // toadstools (diff 7: two -> three, or cap colour)
  const shroom = (x, y, s, cap) => {
    RR(c, x - 4 * s, y - 12 * s, 8 * s, 13 * s, 3, "#fdf6e9");
    c.fillStyle = cap; c.beginPath(); c.arc(x, y - 11 * s, 12 * s, Math.PI, 0); c.fill();
    C(c, x - 5 * s, y - 16 * s, 2.2 * s, "#fff"); C(c, x + 4 * s, y - 19 * s, 1.8 * s, "#fff");
  };
  shroom(240, 368, 1, "#d64545"); shroom(262, 370, 0.75, "#d64545");
  if (d()) shroom(252, 358, 0.9, "#7b5ea7");
  // sleeping cat on cushion (diff 9: present -> cushion only + yarn)
  E(c, 516, 344, 34, 11, "#f2d5a7");
  if (!d()) cat(c, 514, 332, 1.15, "#e8e2d4", "#b8ab90");
  else {
    C(c, 510, 332, 11, "#e4572e");
    c.strokeStyle = "rgba(255,255,255,.6)"; c.lineWidth = 2;
    c.beginPath(); c.arc(510, 332, 8, 0.4, 2.6); c.stroke();
    c.beginPath(); c.arc(510, 332, 5, 2.8, 5.4); c.stroke();
    c.strokeStyle = "#e4572e"; c.lineWidth = 2.4;
    c.beginPath(); c.moveTo(520, 338); c.quadraticCurveTo(542, 348, 532, 360); c.stroke();
  }
  // tools + bucket
  LN(c, 398, 368, 412, 322, 5, "#8a6544");
  TRI(c, 404, 322, 420, 322, 412, 306, "#9fb6c4");
  c.fillStyle="#54626e"; c.beginPath(); c.moveTo(96,356); c.lineTo(120,356); c.lineTo(116,380); c.lineTo(100,380); c.closePath(); c.fill();
  E(c, 108, 356, 12, 3.5, "#7fc4dd");
}

const LEVELS = [
  { name: "The Harbour of Almosts", sub: "dawn · pier 9", diffs: HARBOUR_DIFFS, draw: harbour, ink: "#17384a" },
  { name: "The Night Market of Almosts", sub: "lanterns · tea & noodles", diffs: MARKET_DIFFS, draw: market, ink: "#f3e9d2" },
  { name: "The Glasshouse of Almosts", sub: "ferns · fountain · mist", diffs: GLASS_DIFFS, draw: glasshouse, ink: "#23402c" },
];
