// Fig 1 · 스피릿 스틸과 스피릿 세이프: 하트 컷을 어디서 끊느냐
import * as k from "./kit/iso-kit.mjs";
import { scene } from "./scene.mjs";
import { abvAt as abvOf } from "./model.mjs";

export const CUT_W = 960, CUT_H = 560;
const PLATE = { x: -200, y: -80, w: 410, d: 146, r: 10 };
// 스피릿 스틸
const ST = [-138, -26];
const ST_BASE = 10;
const STILL = [[0, 24], [2, 28, 1], [12, 31, 1], [24, 29, 1], [34, 22, 1], [40, 15, 1], [44, 13, 1], [50, 15.5, 1], [56, 13, 1], [62, 8.6, 1], [70, 7, 1], [100, 6.2], [104, 6.2]];
const ST_TOP = ST_BASE + 104;
// 응축기 (받침대 위)
const CO = [-62, -26];
const CO_Z = 50, CO_H = 70, CO_R = 10;
// 스피릿 세이프
const SAFE = { x: -26, y: -12, w: 62, d: 32, r: 1.5 };
const SAFE_Z = 10, SAFE_TOP = 42;
const PIV = [SAFE.x + 31, SAFE.y + 8, 30];
const FUN = [[SAFE.x + 17, SAFE.y + 21], [SAFE.x + 45, SAFE.y + 21]]; // 0 = 페인트, 1 = 스피릿
const FUN_Z = 22;
const HJ = [SAFE.x + 55, SAFE.y + 25]; // 비중계 유리병
const HJ_R = 3.6;
// 리시버
const FR = [92, -32], SR = [164, 10], RR = 17, R_Z = 4, R_H = 26;
// 증류 기록판 (뒤)
const BOARD = { x: -44, y: -70, w: 168, d: 4, r: 1 };
const BOARD_H = 106;
export const CHART = { x0: -32, x1: 112, z0: 14, k: 0.98, y: BOARD.y + BOARD.d + 0.05 };
export const chartX = (t) => CHART.x0 + (CHART.x1 - CHART.x0) * t;
export const chartZ = (abv) => CHART.z0 + abv * CHART.k;

export function buildCut() {
  const P = k.fitProjection([...k.boxCorners(PLATE, -17, 0), [ST[0], ST[1], ST_TOP + 12], [BOARD.x, BOARD.y, BOARD_H + 4], [CO[0], CO[1], CO_Z + CO_H + 12]], CUT_W, CUT_H, { pad: 24, azimuth: 55 });
  const sc = scene(P);
  const { S, L, D, G, at, up, put, halo } = sc;
  const [vx, vy] = k.towardViewer(P);

  // ── 받침판 ──
  const base = sc.plate(PLATE, { strip: { x: -150, y: PLATE.y + PLATE.d - 13, w: 300, d: 7, r: 1 }, label: { x: -190, y: 30, w: 58, d: 26, r: 2, text: "SPIRIT STILL HOUSE" } });

  // ── 증류 기록판 ──
  {
    const out = [];
    for (const x of [BOARD.x + 10, BOARD.x + BOARD.w - 10]) out.push(S(k.slabOf({ x: x - 7, y: BOARD.y - 5, w: 14, d: 14, r: 1 }, 0, 3, P, 2, 0.4), { tone: "lo" }));
    out.push(S(k.slabOf(BOARD, 0, BOARD_H, P, 3, 0.4), { tone: "mid" }));
    const face = BOARD.y + BOARD.d;
    const seg = (a, b) => k.segment(a, b, P);
    // 축: 왼쪽 세로(t=0), 오른쪽 세로(t=1), 바닥(0%)
    const axes = [seg([chartX(0), face, chartZ(0)], [chartX(0), face, chartZ(90)]), seg([chartX(1), face, chartZ(0)], [chartX(1), face, chartZ(90)]), seg([chartX(0), face, chartZ(0)], [chartX(1), face, chartZ(0)])];
    out.push(L(axes.join(""), { tone: "mid" }));
    const minor = [], major = [], grid = [];
    for (let a = 0; a <= 90; a += 5) {
      const big = a % 10 === 0;
      (big ? major : minor).push(seg([chartX(0) - (big ? 4 : 2.4), face, chartZ(a)], [chartX(0), face, chartZ(a)]));
      if (big && a > 0) grid.push(seg([chartX(0), face, chartZ(a)], [chartX(1), face, chartZ(a)]));
    }
    for (let i = 1; i < 10; i++) minor.push(seg([chartX(i / 10), face, chartZ(0)], [chartX(i / 10), face, chartZ(0) - 2]));
    out.push(L(grid.join(""), { tone: "faint" }), L(minor.join(""), { tone: "lo" }), L(major.join(""), { tone: "mid" }));
    for (const a of [20, 40, 60, 80]) out.push(k.faceTextSvg(k.sideMatrix([chartX(0) - 5.5, face], chartZ(a) - 1.2, P, "left"), String(a), { size: 3, tone: "lo", anchor: "end" }));
    out.push(k.faceTextSvg(k.sideMatrix([chartX(0), face], BOARD_H - 5, P, "left"), "SPIRIT RUN · % ABV", { size: 3.6, tone: "mid" }));
    out.push(k.faceTextSvg(k.sideMatrix([chartX(1), face], chartZ(0) - 6.5, P, "left"), "TIME →", { size: 3, tone: "lo", anchor: "end" }));
    out.push(D([[BOARD.x + 3, face, BOARD_H - 3], [BOARD.x + BOARD.w - 3, face, BOARD_H - 3], [BOARD.x + 3, face, 3], [BOARD.x + BOARD.w - 3, face, 3]].map(at), { size: 0.5 }));
    // 하트 구간 면(살아서 바뀜), 곡선, 컷 선, 표시점
    const curve = [];
    for (let i = 0; i <= 80; i++) { const t = i / 80; curve.push(at([chartX(t), face, chartZ(abvOf(t))])); }
    out.push(`<path data-part="heart-band" class="heart-band" d=""/>`);
    out.push(`<path class="iso-line run-curve" data-tone="hi" d="${k.pathOf(curve)}"/>`);
    out.push(`<path data-part="cut-start" class="iso-line cut-line" data-tone="lit" d=""/><path data-part="cut-end" class="iso-line cut-line" data-tone="lit" d=""/>`);
    out.push(`<circle data-part="marker" class="run-marker" r="2.6" cx="0" cy="0"/>`);
    put([BOARD.x + BOARD.w / 2, BOARD.y, 0], `<g data-tip="board">${out.join("")}</g>`, -60);
  }

  // ── 스피릿 스틸 ──
  {
    const [x, y] = ST;
    const parts = [halo(x, y, 30, 6), `<g data-tip="still">`];
    const brick = { x: x - 34, y: y - 34, w: 68, d: 68, r: 2 };
    const seams = [3.4, 6.8].map((z) => k.sideSeam(brick, z, P, 2)).join("");
    parts.push(S(k.slabOf(brick, 0, ST_BASE, P, 2, 0.5), { tone: "lo", inner: L(seams, { tone: "faint" }) }));
    parts.push(k.faceTextSvg(k.sideMatrix([brick.x + 4, brick.y + brick.d], 3.4, P, "left"), "SPIRIT STILL No.2", { size: 2.6, tone: "mid" }));
    const F = up(x, y, ST_BASE);
    const seam = [12].map((s, i) => L(G.arcOf(F, s, [31][i] + 0.02, P, { trim: 0 }), { tone: "lo" })).join("");
    parts.push(`<g class="copper">${S(G.solidOf(STILL, F, P), { tone: "hi", inner: seam })}</g>`);
    parts.push(D(G.dotsOf(F, 12, 31, 28, P, { fade: [0.04, 0.42] }), { size: 0.42 }));
    parts.push(D(G.dotsOf(F, 70, 7, 10, P, { slope: -0.15, fade: [0.04, 0.42] }), { size: 0.36 }));
    // 맨홀, 사이트 글라스 둘(보일 볼 위)
    parts.push(L(k.sideRing([x + vx * 30.4, y + vy * 30.4, ST_BASE + 18], 5.4, "y", P, 24), { tone: "mid" }) + L(k.sideRing([x + vx * 30.6, y + vy * 30.6, ST_BASE + 18], 4.2, "y", P, 20), { tone: "lo" }));
    parts.push(D([at([x + vx * 30.8, y + vy * 30.8, ST_BASE + 22.4])], { size: 0.7, tone: "hi" }));
    for (const s of [47, 52]) parts.push(L(k.sideRing([x + vx * 15.2, y + vy * 15.2, ST_BASE + s], 1.5, "y", P, 14), { tone: "mid" }));
    parts.push(`<g data-part="boil">${D([at([x + vx * 15.4, y + vy * 15.4, ST_BASE + 52])], { size: 1.1, tone: "lit" })}</g>`);
    // 라인 암 → 응축기 위
    sc.pipeInto([[x, y, ST_TOP - 1], [x, y, ST_TOP + 6], [x + 14, y, ST_TOP + 8], [CO[0], CO[1], CO_Z + CO_H + 8], [CO[0], CO[1], CO_Z + CO_H + 1]], 3, 6, parts, "hi", "copper");
    // 응축기: 다리 넷, 받침, 몸통, 냉각수 관
    parts.push(`</g><g data-tip="condenser">`);
    const legs = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [CO[0] + a * 8, CO[1] + b * 8]).sort((p, q) => sc.depth([...p, 0]) - sc.depth([...q, 0]));
    const back = legs.slice(0, 3), front = legs.slice(3);
    for (const [lx, ly] of back) parts.push(S(k.slabOf({ x: lx - 1.4, y: ly - 1.4, w: 2.8, d: 2.8, r: 0.4 }, 0, CO_Z, P, 1, 0.2), { tone: "mid" }));
    parts.push(S(k.cylinder(CO[0], CO[1], 3, CO_Z - 6, 6, P, 20), { tone: "hi" }));
    parts.push(S(k.slabOf({ x: CO[0] - 11, y: CO[1] - 11, w: 22, d: 22, r: 2 }, CO_Z - 2, 2, P, 2, 0.3), { tone: "mid" }));
    for (const [lx, ly] of front) parts.push(S(k.slabOf({ x: lx - 1.4, y: ly - 1.4, w: 2.8, d: 2.8, r: 0.4 }, 0, CO_Z - 2, P, 1, 0.2), { tone: "mid" }));
    const bands = [CO_Z + 18, CO_Z + 36, CO_Z + 54].map((z) => k.sideArc(CO[0], CO[1], CO_R, z, P, 24)).join("");
    parts.push(`<g class="copper">${S(k.cylinder(CO[0], CO[1], CO_R, CO_Z, CO_H, P, 40), { tone: "hi", crease: "none", inner: L(bands, { tone: "lo" }) })}</g>`);
    parts.push(`<g class="copper">${S(G.solidOf([[0, CO_R + 0.6], [1.6, CO_R + 0.6], [2.4, CO_R - 1, 1], [5, 5, 1], [7, 3.4]], up(CO[0], CO[1], CO_Z + CO_H), P), { tone: "hi" })}</g>`);
    for (const z of [CO_Z + 10, CO_Z + CO_H - 10]) {
      parts.push(S(G.disc(0, 4.5, 1.6, G.frameAlong([CO[0] + vx * CO_R, CO[1] + vy * CO_R, z], [vx, vy, 0]), P), { tone: "mid" }));
      parts.push(D([at([CO[0] + vx * (CO_R + 4.6), CO[1] + vy * (CO_R + 4.6), z])], { size: 0.6, tone: "hi" }));
    }
    parts.push(`</g>`);
    put([x + 20, y, 0], parts.join(""));
  }
  // 응축기 → 세이프 (뚜껑으로)
  sc.pipe([[CO[0], CO[1], CO_Z - 6], [CO[0], CO[1], CO_Z - 10], [PIV[0] - 20, CO[1], CO_Z - 10], [PIV[0] - 20, PIV[1], CO_Z - 10], [PIV[0] - 20, PIV[1], SAFE_TOP + 3.6]], 1.6, 4, "mid", 0, "copper");

  // ── 스피릿 세이프 ──
  {
    const out = [halo(SAFE.x + SAFE.w / 2, SAFE.y + SAFE.d / 2, 30, 5)];
    out.push(S(k.slabOf(k.insetPlan(SAFE, -3), 0, SAFE_Z, P, 2, 0.5), { tone: "lo", inner: L(k.sideSeam(k.insetPlan(SAFE, -3), 3.5, P, 2), { tone: "faint" }) }));
    const box = SAFE;
    out.push(`<g class="brass">${S(k.slabOf(box, SAFE_Z, 3, P, 1.5, 0.3), { tone: "mid" })}</g>`);
    const posts = [[box.x, box.y], [box.x + box.w, box.y], [box.x, box.y + box.d], [box.x + box.w, box.y + box.d]].map(([px, py]) => ({ x: Math.min(Math.max(px - 1.6, box.x), box.x + box.w - 3.2), y: Math.min(Math.max(py - 1.6, box.y), box.y + box.d - 3.2), w: 3.2, d: 3.2, r: 0.4 }));
    posts.sort((a, b) => sc.depth([a.x, a.y, 0]) - sc.depth([b.x, b.y, 0]));
    const post = (p) => `<g class="brass">${S(k.slabOf(p, SAFE_Z + 3, SAFE_TOP - SAFE_Z - 3, P, 1, 0.2), { tone: "mid" })}</g>`;
    out.push(...posts.slice(0, 3).map(post));
    // 안쪽: 깔때기 두 개, 비중계 병, 스파우트 축
    for (const [i, [fx, fy]] of FUN.entries()) {
      out.push(`<g class="brass">${S(G.solidOf([[0, 2], [4, 2.2], [6, 5.4, 1], [FUN_Z - SAFE_Z - 3, 6]], up(fx, fy, SAFE_Z + 3), P), { tone: "mid" })}</g>`);
      out.push(L(k.ring(fx, fy, 4.6, FUN_Z, P, 28), { tone: "lo" }));
      out.push(`<g data-funnel="${i}">${L(k.ring(fx, fy, 6, FUN_Z, P, 32), { tone: "hi" })}</g>`);
    }
    out.push(S(k.cylinder(PIV[0], PIV[1], 2.4, SAFE_Z + 3, PIV[2] - SAFE_Z - 3, P, 18), { tone: "mid" }));
    out.push(S(k.cylinder(PIV[0], PIV[1], 3.6, PIV[2], 3, P, 22), { tone: "mid" }));
    out.push(`<path data-part="spout" class="iso-line spout" data-tone="lit" d=""/>`);
    out.push(`<g data-part="spout-tip">${D([at([...FUN[0], FUN_Z + 2])], { size: 1.2, tone: "lit" })}</g>`);
    // 비중계 병 + 비중계(살아 움직임)
    out.push(S(k.cylinder(HJ[0], HJ[1], HJ_R + 1.2, SAFE_Z + 3, 1.6, P, 24), { tone: "mid" }));
    out.push(`<g class="newmake">${S(k.cylinder(HJ[0], HJ[1], HJ_R - 0.4, SAFE_Z + 4.6, 16, P, 24), { tone: "mid", crease: "none" })}</g>`);
    const hydro = [];
    hydro.push(S(G.solidOf([[0, 0.4], [0.8, 1.6, 1], [2, 2.1, 1], [7, 2.1, 1], [9, 0.9, 1], [10, 0.7]], up(HJ[0], HJ[1], 0), P), { tone: "hi", lit: true }));
    hydro.push(S(k.cylinder(HJ[0], HJ[1], 0.7, 10, 16, P, 12), { tone: "hi", crease: "none", lit: true }));
    out.push(`<g data-part="safe-hydro" transform="${k.translateAlong(P, [0, 0, SAFE_Z + 6])}">${hydro.join("")}</g>`);
    out.push(L(k.cylinder(HJ[0], HJ[1], HJ_R, SAFE_Z + 4.6, 24, P, 24).outline, { tone: "hi" }) + L(k.ring(HJ[0], HJ[1], HJ_R, SAFE_Z + 28.6, P, 24), { tone: "hi" }));
    // 유리창 (앞·오른쪽) - 반투명
    const gz0 = SAFE_Z + 3, gz1 = SAFE_TOP;
    const front = [[box.x, box.y + box.d, gz0], [box.x + box.w, box.y + box.d, gz0], [box.x + box.w, box.y + box.d, gz1], [box.x, box.y + box.d, gz1]].map(at);
    const right = [[box.x + box.w, box.y, gz0], [box.x + box.w, box.y + box.d, gz0], [box.x + box.w, box.y + box.d, gz1], [box.x + box.w, box.y, gz1]].map(at);
    out.push(`<path class="safe-glass" d="${k.pathOf(front, true)}"/><path class="safe-glass side" d="${k.pathOf(right, true)}"/>`);
    // 앞 기둥 + 가로대
    out.push(post(posts[3]));
    out.push(`<g class="brass">${S(k.slabOf({ x: box.x, y: box.y + box.d - 2, w: box.w, d: 2, r: 0.3 }, SAFE_Z + 13, 1.6, P, 1, 0.2), { tone: "mid" })}</g>`);
    // 뚜껑 + 세관 자물쇠
    out.push(`<g class="brass">${S(k.slabOf(k.insetPlan(box, -1.2), SAFE_TOP, 3.4, P, 2, 0.5), { tone: "mid" })}</g>`);
    out.push(`<g class="brass">${S(k.slabOf(k.insetPlan(box, 4), SAFE_TOP + 3.4, 1.4, P, 2, 0.3), { tone: "mid" })}</g>`);
    out.push(k.faceTextSvg(k.topMatrix([box.x + 9, box.y + box.d - 9], SAFE_TOP + 4.8, P, "x"), "SPIRIT SAFE", { size: 3.6, tone: "mid" }));
    const lock = { x: box.x + box.w / 2 - 3, y: box.y + box.d + 1.2, w: 6, d: 1.6, r: 0.4 };
    out.push(S(k.slabOf(lock, SAFE_TOP - 6, 5, P, 1, 0.2), { tone: "lo" }));
    out.push(L(k.sideRing([lock.x + 3, lock.y + lock.d, SAFE_TOP - 0.2], 1.6, "y", P, 14), { tone: "mid" }));
    out.push(D([at([lock.x + 3, lock.y + lock.d, SAFE_TOP - 3.4])], { size: 0.5, tone: "hi" }));
    out.push(D(k.corners(k.insetPlan(box, 2.4), 0).map(([x, y]) => at([x, y, SAFE_TOP + 3.4])), { size: 0.45 }));
    put([SAFE.x + SAFE.w / 2, SAFE.y + SAFE.d / 2, 0], `<g data-tip="safe">${out.join("")}</g>`);
  }

  // ── 세이프 → 리시버 ──
  const OUT_Z = 15;
  sc.pipe([[SAFE.x + SAFE.w + 3, SAFE.y + 8, OUT_Z], [FR[0], SAFE.y + 8, OUT_Z], [FR[0], FR[1] + RR + 0.4, OUT_Z]], 1.6, 5, "mid", 0, "copper");
  sc.pipe([[SAFE.x + SAFE.w + 3, SAFE.y + 24, OUT_Z], [SR[0] - RR - 0.4, SAFE.y + 24, OUT_Z]], 1.6, 5, "mid", 0, "copper");
  for (const yy of [SAFE.y + 8, SAFE.y + 24]) put([SAFE.x + SAFE.w + 1, yy, 0], S(G.disc(0, 3, 1.2, G.frameAlong([SAFE.x + SAFE.w + 0.2, yy, OUT_Z], [1, 0, 0]), P), { tone: "mid" }), 2);

  // ── 리시버 ──
  for (const [i, [x, y]] of [FR, SR].entries()) {
    const out = [halo(x, y, RR, 5)];
    const pl = { x: x - RR - 4, y: y - RR - 4, w: RR * 2 + 8, d: RR * 2 + 8, r: 2 };
    out.push(S(k.slabOf(pl, 0, R_Z, P, 2, 0.4), { tone: "lo" }));
    out.push(k.faceTextSvg(k.sideMatrix([pl.x + 3, pl.y + pl.d], 1.2, P, "left"), i === 0 ? "FEINTS RECEIVER" : "SPIRIT RECEIVER", { size: 2.3, tone: "mid" }));
    const hoops = [R_Z + 6, R_Z + R_H - 6].map((z) => k.sideArc(x, y, RR, z, P, 28)).join("");
    out.push(S(k.cylinder(x, y, RR, R_Z, R_H, P, 48), { tone: "hi", crease: "none", inner: L(hoops, { tone: "lo" }) }));
    out.push(S(G.solidOf([[0, RR + 0.4], [1.4, RR + 0.4], [2.2, RR - 1, 1], [6, 10, 1], [7.6, 4.6], [9, 4.6]], up(x, y, R_Z + R_H), P), { tone: "hi" }));
    out.push(D(G.dotsOf(up(x, y, R_Z + R_H + 1.4), 0, RR - 0.6, 16, P, { fade: [0.04, 0.42] }), { size: 0.4 }));
    // 눈금 사이트 튜브 (앞)
    const a = Math.atan2(vy, vx) + (i === 0 ? 0.55 : -0.55);
    const tx = x + Math.cos(a) * (RR + 3.4), ty = y + Math.sin(a) * (RR + 3.4);
    for (const z of [R_Z + 2, R_Z + R_H - 2]) out.push(S(G.disc(0, 1.8, 3.4, G.frameAlong([x + Math.cos(a) * RR, y + Math.sin(a) * RR, z], [Math.cos(a), Math.sin(a), 0]), P), { tone: "mid" }));
    out.push(`<g class="${i === 0 ? "feints" : "newmake"}" data-level="${i}">${S(k.cylinder(tx, ty, 1.1, R_Z + 3, 1, P, 14), { tone: "mid", crease: "none" })}</g>`);
    out.push(L(k.cylinder(tx, ty, 1.6, R_Z + 2, R_H - 4, P, 16).outline, { tone: "hi" }));
    const tk = [];
    for (let j = 1; j < 5; j++) tk.push(k.segment([tx + Math.cos(a + 1.57) * 1.6, ty + Math.sin(a + 1.57) * 1.6, R_Z + 2 + j * ((R_H - 4) / 5)], [tx + Math.cos(a + 1.57) * 3.2, ty + Math.sin(a + 1.57) * 3.2, R_Z + 2 + j * ((R_H - 4) / 5)], P));
    out.push(L(tk.join(""), { tone: "lo", free: "end" }));
    put([x, y, 0], `<g data-tip="${i === 0 ? "feints" : "spirit"}">${out.join("")}</g>`);
  }

  const svg = k.figureSvg({
    width: CUT_W,
    height: CUT_H,
    label: "스피릿 스틸 하우스. 왼쪽에 구리 스피릿 스틸과 응축기, 가운데에 자물쇠가 달린 유리 상자인 스피릿 세이프, 오른쪽에 페인트 리시버와 스피릿 리시버, 뒤쪽에 증류 도수 기록판이 있습니다. 증류가 진행되면 세이프 안의 주둥이가 하트 구간에서만 스피릿 리시버 쪽으로 돌아갑니다.",
    body: [base, ...sc.finish()],
  });
  return {
    svg,
    config: { P, PIV, FUN, FUN_Z, HJ, SAFE_Z, R: [[...FR], [...SR]], RR, R_Z, R_H, vx, vy, CHART, BOARD_FACE: BOARD.y + BOARD.d },
  };
}
