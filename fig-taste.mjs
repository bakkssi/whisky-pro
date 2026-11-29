// Fig 4 · 테이스팅 매트: 글렌캐런 잔(물 양에 따라 수위), 피펫, 물 주전자, 캐스크 스트렝스 병, 도수 다이얼, 노트
import * as k from "./kit/iso-kit.mjs";
import { scene } from "./scene.mjs";

export const TASTE_W = 960, TASTE_H = 560;
const PLATE = { x: -140, y: -72, w: 282, d: 134, r: 10 };
const GL = [6, 4];
const SC = 1.0;
const OUTER = [[0, 13], [3, 13], [4.5, 11, 1], [6, 5.2, 1], [9, 5.2, 1], [11, 10, 1], [16, 15.5, 1], [22, 15.6, 1], [32, 11.2, 1], [42, 8.4, 1], [47, 8.7]].map(([s, r, f]) => (f ? [s * SC, r * SC, 1] : [s * SC, r * SC]));
const BOT = 10.6 * SC;
const rOut = (s) => { for (let i = 1; i < OUTER.length; i++) if (s <= OUTER[i][0]) { const [s0, r0] = OUTER[i - 1], [s1, r1] = OUTER[i]; return r0 + ((r1 - r0) * (s - s0)) / (s1 - s0); } return OUTER[OUTER.length - 1][1]; };
const rIn = (s) => Math.max(0.5, rOut(s) - 1.1);
export const DRAM_ML = 30, WATER_MAX = 30;
// 부피 → 높이 (ml 단위는 30ml가 bowl 바닥에서 9.5 단위 높이가 되도록 맞춘다)
const volU = (h) => { let v = 0; const n = 80; for (let i = 0; i < n; i++) { const s = BOT + (h * (i + 0.5)) / n; v += Math.PI * rIn(s) ** 2 * (h / n); } return v; };
const ML_PER_U = DRAM_ML / volU(6.5 * SC);
const heightFor = (ml) => { let lo = 0, hi = 40 * SC; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (volU(m) * ML_PER_U < ml) lo = m; else hi = m; } return (lo + hi) / 2; };
const DIAL = [96, 34], DIAL_R = 19, DIAL_Z = 20, DIAL_H = 5, DIAL_TOP = DIAL_Z + DIAL_H;
export const ABV_MAX = 70;
const SWEEP = Math.PI * 1.5, SWEEP_FROM = -Math.PI * 0.75;
const abvA = (a) => SWEEP_FROM + (SWEEP * a) / ABV_MAX;
const PIP = [GL[0] - 2, GL[1] - 1], PIP_TIP = 58;

export function buildTaste() {
  const P = k.fitProjection([...k.boxCorners(PLATE, -17, 0), [PIP[0], PIP[1] - 34, PIP_TIP + 30], [-112, -36, 78]], TASTE_W, TASTE_H, { pad: 26, azimuth: 50 });
  const sc = scene(P);
  const { S, L, D, G, at, up, put, halo } = sc;
  const [vx, vy] = k.towardViewer(P);
  const base = sc.plate(PLATE, { strip: { x: -40, y: PLATE.y + PLATE.d - 13, w: 160, d: 7, r: 1 }, label: { x: -130, y: 46, w: 52, d: 22, r: 2, text: "NOSING MAT" } });

  // ── 글렌캐런 잔 + 수위 31단계 ──
  {
    const [x, y] = GL;
    const F = up(x, y, 0);
    const out = [halo(x, y, 18, 5)];
    out.push(`<g class="glass">${S(G.solidOf(OUTER, F, P), { tone: "hi", crease: "none" })}</g>`);
    const levels = [];
    for (let w = 0; w <= WATER_MAX; w++) {
      const h = heightFor(DRAM_ML + w);
      const prof = [];
      const n = 10;
      for (let i = 0; i <= n; i++) { const s = BOT + (h * i) / n; prof.push(i === 0 || i === n ? [s, rIn(s)] : [s, rIn(s), 1]); }
      levels.push(`<g data-level="${w}"${w === 0 ? "" : ' style="display:none"'}>${S(G.solidOf(prof, F, P, { steps: 40 }), { tone: "mid", crease: "none" })}</g>`);
    }
    out.push(`<g class="dram taste-liquid" data-part="liquid">${levels.join("")}</g>`);
    const top = OUTER[OUTER.length - 1];
    out.push(L(G.circleOf(F, top[0], top[1], P, 64), { tone: "hi" }));
    out.push(L(G.arcOf(F, 3 * SC, 13 * SC, P, { trim: 0 }), { tone: "mid" }));
    out.push(L(G.solidOf(OUTER, F, P).outline, { tone: "lit" }));
    // 하이라이트
    const side = [-vy, vx];
    const hl = [];
    for (let s = 15 * SC; s <= 30 * SC; s += 1.5) { const r = rOut(s) + 0.1; hl.push(at([x + (vx * 0.55 - side[0] * 0.83) * r, y + (vy * 0.55 - side[1] * 0.83) * r, s])); }
    out.push(k.fadeLineSvg(hl, { fade: [4, 4], tone: "hi" }));
    put([x, y, 0], `<g data-tip="glass">${out.join("")}</g>`);
    var LEVEL_Z = (w) => heightFor(DRAM_ML + w) + BOT;
  }

  // ── 피펫 (스탠드에 꽂힘) ──
  {
    const [x, y] = PIP;
    const out = [];
    const sx = x - 4, sy = y - 34;
    // 스탠드(잔 뒤): 받침, 기둥, 팔
    const stand = [];
    stand.push(S(k.cylinder(sx, sy, 7, 0, 2.4, P, 28, 0.4), { tone: "mid" }));
    stand.push(S(k.cylinder(sx, sy, 1.4, 2.4, PIP_TIP + 26, P, 14), { tone: "mid", crease: "none" }));
    stand.push(S(k.cylinder(sx, sy, 2.4, PIP_TIP + 16, 4, P, 16), { tone: "mid" }));
    put([sx, sy, 0], `<g data-tip="pipette">${stand.join("")}</g>`);
    sc.pipeInto([[sx, sy, PIP_TIP + 18], [x, y, PIP_TIP + 18]], 1, 3, out, "mid");
    out.push(S(k.cylinder(x, y, 2.2, PIP_TIP + 16, 4, P, 18), { tone: "mid" }));
    out.push(`<g class="glass">${S(G.solidOf([[0, 0.5], [3, 1.2, 1], [8, 1.6], [26, 1.6]], up(x, y, PIP_TIP), P), { tone: "hi", crease: "none" })}</g>`);
    out.push(`<g class="water">${S(k.cylinder(x, y, 1.1, PIP_TIP + 3, 12, P, 14), { tone: "mid", crease: "none" })}</g>`);
    out.push(`<g class="bulb">${S(G.solidOf([[0, 2], [2, 3.6, 1], [6, 4.2, 1], [10, 3, 1], [12, 1.5]], up(x, y, PIP_TIP + 26), P), { tone: "mid" })}</g>`);
    out.push(`<circle data-part="drop" class="drop" r="1.6" cx="0" cy="0" style="opacity:0"/>`);
    put([x, y, PIP_TIP], `<g data-tip="pipette">${out.join("")}</g>`, 30);
  }

  // ── 물 주전자 ──
  {
    const [x, y] = [-62, 30];
    const F = up(x, y, 0);
    const out = [halo(x, y, 14, 5)];
    out.push(`<g class="glass">${S(G.solidOf([[0, 11], [1.5, 12, 1], [16, 12.4, 1], [26, 10, 1], [30, 9.4, 1], [33, 10.4]], F, P), { tone: "hi", crease: "none" })}</g>`);
    out.push(`<g class="water">${S(G.solidOf([[1.6, 11], [18, 11.4]], F, P), { tone: "mid", crease: "none" })}</g>`);
    out.push(L(G.circleOf(F, 33, 10.4, P, 48), { tone: "hi" }));
    out.push(L(G.solidOf([[0, 11], [1.5, 12, 1], [16, 12.4, 1], [26, 10, 1], [30, 9.4, 1], [33, 10.4]], F, P).outline, { tone: "hi" }));
    // 손잡이 (뒤쪽)
    const ha = Math.atan2(-vy, -vx) + 0.9;
    const hx = Math.cos(ha), hy = Math.sin(ha);
    sc.pipeInto([[x + hx * 12.2, y + hy * 12.2, 24], [x + hx * 19, y + hy * 19, 22], [x + hx * 19, y + hy * 19, 8], [x + hx * 12.4, y + hy * 12.4, 6]], 1.3, 4, out, "hi");
    put([x, y, 0], `<g data-tip="jug">${out.join("")}</g>`);
  }

  // ── 캐스크 스트렝스 병 ──
  {
    const [x, y] = [-112, -36];
    const F = up(x, y, 0);
    const out = [halo(x, y, 12, 5)];
    out.push(`<g class="dram dram-bottle">${S(G.solidOf([[0, 10.4], [0.8, 11.2, 1], [2, 11.4], [44, 11.4], [45.5, 11, 1], [50, 8, 1], [54, 4.8, 1], [57, 3.9, 1], [70, 3.7]], F, P), { tone: "mid", crease: "none" })}</g>`);
    out.push(S(G.lathe([[14, 11.55], [36, 11.55]], F, P, { rims: "all" }), { tone: "mid", crease: "none", inner: L(G.arcOf(F, 18, 11.55, P) + G.arcOf(F, 31, 11.55, P), { tone: "faint" }) }));
    out.push(k.faceTextSvg(k.sideMatrix([x, y + 11.6], 26.5, P, "left"), "CASK STRENGTH", { size: 2.2, tone: "mid", anchor: "middle" }));
    out.push(k.faceTextSvg(k.sideMatrix([x, y + 11.6], 22.4, P, "left"), "58.4% vol · NCF", { size: 2, tone: "lo", anchor: "middle" }));
    out.push(S(G.solidOf([[0, 4.1], [1.2, 4.1], [1.2, 5.4], [7, 5.4, 1], [8, 4.8]], up(x, y, 68), P), { tone: "mid" }));
    out.push(L(k.knurl(x, y, 5.4, 70.6, 74.6, 26, P), { tone: "lo" }));
    put([x, y, 0], `<g data-tip="bottle">${out.join("")}</g>`);
  }

  // ── 노트 + 연필 ──
  {
    const pad = { x: 40, y: -66, w: 46, d: 58, r: 1.5 };
    const out = [S(k.slabOf(pad, 0, 2.4, P, 1.5, 0.4), { tone: "hi" })];
    const lines = [];
    for (let i = 0; i < 9; i++) lines.push(k.lineOnTop([pad.x + 5, pad.y + 12 + i * 5], [pad.x + pad.w - 4, pad.y + 12 + i * 5], 2.4, P));
    out.push(L(lines.join(""), { tone: "faint", free: true }));
    out.push(k.faceTextSvg(k.topMatrix([pad.x + 5, pad.y + 7.5], 2.4, P, "x"), "NOSE · PALATE · FINISH", { size: 2.4, tone: "mid" }));
    out.push(D(Array.from({ length: 8 }, (_, i) => at([pad.x + 4 + i * 5.4, pad.y + 2.2, 2.4])), { size: 0.7 }));
    sc.pipeInto([[pad.x + pad.w + 4, pad.y + 6, 3.2], [pad.x + pad.w + 10, pad.y + 50, 3.2]], 1.4, 3, out, "mid");
    put([pad.x + pad.w / 2, pad.y + pad.d / 2, 0], `<g data-tip="notes">${out.join("")}</g>`, -10);
  }

  // ── 도수 다이얼 ──
  {
    const [x, y] = DIAL;
    const out = [];
    out.push(S(k.cylinder(x, y, 10, 0, 3, P, 32, 0.5), { tone: "mid" }));
    out.push(D(G.dotsOf(up(x, y, 3), 0, 8, 6, P, { all: true }), { size: 0.45 }));
    out.push(S(k.cylinder(x, y, 2.8, 3, DIAL_Z - 3, P, 18), { tone: "mid", crease: "none" }));
    out.push(S(k.cylinder(x, y, DIAL_R, DIAL_Z, DIAL_H, P, 72, 0.7), { tone: "hi", crease: "lo" }));
    out.push(L(k.knurl(x, y, DIAL_R, DIAL_TOP - 2.4, DIAL_TOP, 80, P, 0.3), { tone: "lo" }));
    out.push(L(k.ring(x, y, DIAL_R - 1.8, DIAL_TOP, P, 72), { tone: "lo" }));
    const minor = [], major = [];
    for (let v = 0; v <= 70; v += 5) {
      const a = abvA(v), big = v % 10 === 0;
      const r0 = DIAL_R - 1.8, r1 = r0 - (big ? 2.6 : 1.4);
      (big ? major : minor).push(k.lineOnTop([x + Math.sin(a) * r0, y - Math.cos(a) * r0], [x + Math.sin(a) * r1, y - Math.cos(a) * r1], DIAL_TOP, P));
      if (v % 20 === 0) out.push(k.faceTextSvg(k.topMatrix([x + Math.sin(a) * (r1 - 3), y - Math.cos(a) * (r1 - 3) + 0.9], DIAL_TOP, P, "x"), String(v), { size: 2.2, tone: "lo", anchor: "middle" }));
    }
    out.push(L(minor.join(""), { tone: "lo", free: "end" }), L(major.join(""), { tone: "mid", free: "end" }));
    // 46% (흐려지는 선)과 20% (블렌더 노징) 표시
    for (const [v, cls] of [[46, "mark-haze"], [20, "mark-nose"]]) { const a = abvA(v); out.push(`<g class="${cls}">${D([at([x + Math.sin(a) * (DIAL_R - 6.4), y - Math.cos(a) * (DIAL_R - 6.4), DIAL_TOP])], { size: 1.1, tone: "hi" })}</g>`); }
    out.push(k.faceTextSvg(k.topMatrix([x, y + 8.5], DIAL_TOP, P, "x"), "% ABV", { size: 2.4, tone: "lo", anchor: "middle" }));
    out.push(L(k.ring(x, y, 1.6, DIAL_TOP, P, 16), { tone: "mid" }));
    out.push(`<path data-part="abv-needle" class="iso-line" data-tone="lit" data-free="" d="" style="stroke-width:1.3"/>` + D([at([x, y, DIAL_TOP + 0.3])], { size: 1, tone: "hi" }));
    put([x, y, 0], `<g data-tip="dial">${out.join("")}</g>`);
  }

  const svg = k.figureSvg({
    width: TASTE_W,
    height: TASTE_H,
    label: "테이스팅 매트. 가운데 글렌캐런 잔에 위스키 30ml가 있고, 위에 물을 떨어뜨리는 피펫이 스탠드에 꽂혀 있습니다. 왼쪽에 물 주전자와 캐스크 스트렝스 병, 오른쪽에 도수 다이얼과 시음 노트가 있습니다.",
    body: [base, ...sc.finish()],
  });
  const levelZ = Array.from({ length: WATER_MAX + 1 }, (_, w) => LEVEL_Z(w));
  return { svg, config: { P, GL, PIP, PIP_TIP, DIAL, DIAL_R, DIAL_TOP, SWEEP, SWEEP_FROM, ABV_MAX, levelZ, DRAM_ML, WATER_MAX } };
}
