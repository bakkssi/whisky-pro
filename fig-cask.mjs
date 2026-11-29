// Fig 2 · 더니지 숙성고: 뒤에 2단 랙, 앞에 유리 머리의 전시용 통, 해 수 다이얼, 온도계
import * as k from "./kit/iso-kit.mjs";
import { scene } from "./scene.mjs";
import { CASKS } from "./model.mjs";

export const CASK_W = 960, CASK_H = 560;
const PLATE = { x: -200, y: -86, w: 404, d: 156, r: 10 };
const RACK_R = 13, RACK_RH = 11.2, RACK_L = 34;
const RACK_X = [-172, -142, -112, -82, -52];
const RACK_Y0 = -76;
const BEAM_H = 5;
const Z1 = BEAM_H + RACK_R, Z2 = BEAM_H + 2 * RACK_R + 4 + RACK_R;
// 전시용 통
const DX = 24, DY = 8;
// 해 수 다이얼, 온도계
const DIAL = [150, -36], DIAL_R = 15, DIAL_Z = 24, DIAL_H = 5, DIAL_TOP = DIAL_Z + DIAL_H;
export const YEARS_MAX = 30;
const SWEEP = Math.PI * 1.5, SWEEP_FROM = -Math.PI * 0.75;
const TH = { x: 120, y: 30, w: 16, d: 3, r: 1 }, TH_H = 62;

const radius = (R, Rh, L) => (s) => Rh + (R - Rh) * Math.sin((Math.PI * s) / L);
const slope = (R, Rh, L) => (s) => (R - Rh) * (Math.PI / L) * Math.cos((Math.PI * s) / L);

export function buildCask() {
  const P = k.fitProjection([...k.boxCorners(PLATE, -17, 0), [RACK_X[0], RACK_Y0, Z2 + RACK_R + 4], [TH.x, TH.y, TH_H + 4]], CASK_W, CASK_H, { pad: 26, azimuth: 52 });
  const sc = scene(P);
  const { S, L, D, G, at, up, put, halo } = sc;
  const [vx, vy] = k.towardViewer(P);

  // 바닥: 흙바닥 같은 자갈 점
  let base = sc.plate(PLATE, { strip: { x: -120, y: PLATE.y + PLATE.d - 13, w: 220, d: 7, r: 1 }, label: { x: -190, y: 34, w: 60, d: 26, r: 2, text: "WAREHOUSE No.4" } });
  {
    const pts = [];
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 420; i++) {
      const x = PLATE.x + 8 + rnd() * (PLATE.w - 16), y = PLATE.y + 8 + rnd() * (PLATE.d - 16);
      if (x < -126 && y > 28) continue;
      if (y > PLATE.y + PLATE.d - 18) continue;
      pts.push(at([x, y, 0]));
    }
    base += `<g class="gravel">${D(pts, { size: 0.32 })}</g>`;
  }

  // 통 하나: 축은 +y, 머리가 앞(+y)을 본다
  function cask(x, y0, zc, R, Rh, Ls, { head = null, glass = false } = {}) {
    const F = G.frameAlong([x, y0, zc], [0, 1, 0]);
    const r = radius(R, Rh, Ls), sl = slope(R, Rh, Ls);
    const out = [];
    const profile = [];
    for (let i = 0; i <= 24; i++) { const s = (Ls * i) / 24; profile.push([s, r(s), i > 0 && i < 24 ? 1 : 0]); }
    const hoopsAt = [0.09, 0.25, 0.75, 0.91].map((f) => f * Ls);
    const hoops = hoopsAt.map((s) => L(G.arcOf(F, s, r(s) + 0.05, P, { slope: sl(s) }), { tone: "mid" })).join("");
    out.push(`<g class="oak">${S(G.solidOf(profile, F, P, { smooth: { slope: sl, radius: r } }), { tone: "hi", inner: hoops })}</g>`);
    const staves = [];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const facing = G.facingOf(F, a, P, 0);
      if (facing < 0.15) continue;
      const pts = [];
      for (let j = 0; j <= 8; j++) { const s = hoopsAt[1] + ((hoopsAt[2] - hoopsAt[1]) * j) / 8; pts.push(at(G.pointOf(F, s, r(s), a))); }
      staves.push({ d: k.pathOf(pts), alpha: G.fadeOf(facing, [0.15, 0.55]) });
    }
    out.push(k.fadedSvg(staves, { tone: "faint" }));
    // 마개(벙)
    out.push(S(k.cylinder(x, y0 + Ls / 2, R * 0.16, zc + R - 0.5, 1.6, P, 16), { tone: "mid" }));
    // 머리
    out.push(L(G.circleOf(F, Ls, Rh - 0.9, P, 56), { tone: "lo" }));
    if (glass) {
      out.push(`<path data-part="char" class="char-ring" d=""/><path data-part="liquid" class="cask-liquid" d=""/><path data-part="headspace" class="headspace" d=""/>`);
      out.push(`<path class="cask-glass" d="${k.pathOf(Array.from({ length: 56 }, (_, j) => at(G.pointOf(F, Ls, Rh - 1.2, (j / 56) * Math.PI * 2))), true)}"/>`);
      out.push(L(G.circleOf(F, Ls, Rh - 1.2, P, 56), { tone: "hi" }));
      out.push(D(Array.from({ length: 8 }, (_, j) => at(G.pointOf(F, Ls, Rh - 0.5, (j / 8) * Math.PI * 2 + 0.2))), { size: 0.5, tone: "hi" }));
    } else {
      out.push(L(k.segment([x - Rh * 0.8, y0 + Ls, zc - Rh * 0.42], [x + Rh * 0.8, y0 + Ls, zc - Rh * 0.42], P) + k.segment([x - Rh * 0.8, y0 + Ls, zc + Rh * 0.42], [x + Rh * 0.8, y0 + Ls, zc + Rh * 0.42], P), { tone: "faint", free: true }));
      if (head) {
        out.push(k.faceTextSvg(k.sideMatrix([x, y0 + Ls], zc + 1.2, P, "left"), head[0], { size: 2.3, tone: "mid", anchor: "middle" }));
        out.push(k.faceTextSvg(k.sideMatrix([x, y0 + Ls], zc - 2.6, P, "left"), head[1], { size: 1.9, tone: "lo", anchor: "middle" }));
      }
    }
    return out.join("");
  }

  // ── 랙: 바닥 보 두 줄, 1단 통, 판자, 2단 통 ──
  const beam = (y, z) => S(k.slabOf({ x: RACK_X[0] - 16, y: y - 3, w: RACK_X[RACK_X.length - 1] - RACK_X[0] + 32, d: 6, r: 0.6 }, z, 4.4, P, 1, 0.3), { tone: "lo" });
  const ys = [RACK_Y0 + 7, RACK_Y0 + RACK_L - 7];
  put([-112, ys[0], 0], `<g class="oak-beam">${beam(ys[0], 0)}</g>`, -80);
  put([-112, ys[1], 0], `<g class="oak-beam">${beam(ys[1], 0)}</g>`, -79);
  const heads = [["1ST FILL BOURBON", "2012 · No.0417"], ["REFILL HHD", "2009 · No.1122"], ["OLOROSO BUTT", "2015 · No.0091"], ["1ST FILL BOURBON", "2018 · No.0733"], ["REFILL BARREL", "2011 · No.0560"]];
  RACK_X.forEach((x, i) => put([x, RACK_Y0 + RACK_L / 2, Z1 - 30], `<g data-tip="rack">${cask(x, RACK_Y0, Z1, RACK_R, RACK_RH, RACK_L, { head: heads[i] })}</g>`));
  const planks = (z) => ys.map((y) => `<g class="oak-beam">${S(k.slabOf({ x: RACK_X[0] - 14, y: y - 2.5, w: RACK_X[RACK_X.length - 1] - RACK_X[0] + 28, d: 5, r: 0.5 }, z, 4, P, 1, 0.3), { tone: "lo" })}${D([-1, 0, 1, 2].map((j) => at([-112 + j * 30 - 15, y, z + 4])), { size: 0.4 })}</g>`).join("");
  put([-112, RACK_Y0 + RACK_L / 2, Z1 + RACK_R], planks(BEAM_H + 2 * RACK_R - 0.4), 1);
  RACK_X.slice(0, 4).forEach((x, i) => put([x + 15, RACK_Y0 + RACK_L / 2, Z2], `<g data-tip="rack">${cask(x + 15, RACK_Y0, Z2, RACK_R, RACK_RH, RACK_L, { head: heads[(i + 2) % 5] })}</g>`, 2));

  // ── 전시용 통 4종(크기별), 받침목 ──
  const variants = {};
  const vOut = [halo(DX, DY, 30, 6)];
  for (const c of CASKS) {
    const sc3 = Math.cbrt(c.litres / 200);
    const R = 23 * sc3, Rh = R * 0.86, Ls = 56 * sc3;
    const zc = 7 + R;
    const y0 = DY - Ls / 2;
    const parts = [];
    for (const f of [0.2, 0.8]) {
      const yy = y0 + Ls * f;
      parts.push(`<g class="oak-beam">${S(k.slabOf({ x: DX - R - 4, y: yy - 4, w: 2 * R + 8, d: 8, r: 1 }, 0, 4, P, 2, 0.4), { tone: "lo" })}</g>`);
      for (const sx of [-1, 1]) parts.push(`<g class="oak-beam">${S(k.slabOf({ x: DX + sx * R * 0.55 - 3.5, y: yy - 3, w: 7, d: 6, r: 0.6 }, 4, R * 0.28 + 3.2, P, 1, 0.3), { tone: "lo" })}</g>`);
    }
    parts.push(cask(DX, y0, zc, R, Rh, Ls, { glass: true }));
    parts.push(k.faceTextSvg(k.sideMatrix([DX - R - 3, y0 + Ls * 0.8 + 4], 1.4, P, "left"), `${c.en} · ${c.litres} L`, { size: 2.4, tone: "mid" }));
    variants[c.id] = { head: [DX, y0 + Ls, zc], Rh: Rh - 1.2, bung: [DX, y0 + Ls / 2, zc + R + 1.6], R };
    vOut.push(`<g data-tip="display" data-cask="${c.id}"${c.id === "barrel" ? "" : ' style="display:none"'}>${parts.join("")}</g>`);
  }
  put([DX, DY, 0], vOut.join(""));

  // ── 해 수 다이얼 ──
  {
    const [x, y] = DIAL;
    const out = [];
    out.push(S(k.cylinder(x, y, 9, 0, 3, P, 28, 0.5), { tone: "mid" }));
    out.push(D(G.dotsOf(up(x, y, 3), 0, 7, 6, P, { all: true }), { size: 0.45 }));
    out.push(S(k.cylinder(x, y, 2.6, 3, DIAL_Z - 3, P, 18), { tone: "mid", crease: "none" }));
    out.push(S(k.cylinder(x, y, DIAL_R, DIAL_Z, DIAL_H, P, 64, 0.7), { tone: "hi", crease: "lo" }));
    out.push(L(k.knurl(x, y, DIAL_R, DIAL_TOP - 2.4, DIAL_TOP, 72, P, 0.3), { tone: "lo" }));
    out.push(L(k.ring(x, y, DIAL_R - 1.8, DIAL_TOP, P, 64), { tone: "lo" }));
    const ticks = k.radialTicks(x, y, DIAL_R - 2.6, 6, 5, DIAL_TOP, [1.2, 2.6], P, SWEEP_FROM, SWEEP);
    out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
    // 스카치 법정 최소 3년 표시
    const a3 = SWEEP_FROM + SWEEP * (3 / YEARS_MAX);
    out.push(D([at([x + Math.sin(a3) * (DIAL_R - 6.2), y - Math.cos(a3) * (DIAL_R - 6.2), DIAL_TOP])], { size: 0.8, tone: "hi" }));
    out.push(k.faceTextSvg(k.topMatrix([x, y + 7.5], DIAL_TOP, P, "x"), "YEARS", { size: 2.2, tone: "lo", anchor: "middle" }));
    out.push(L(k.ring(x, y, 1.5, DIAL_TOP, P, 16), { tone: "mid" }));
    out.push(`<path data-part="years-needle" class="iso-line" data-tone="lit" data-free="" d="" style="stroke-width:1.2"/>` + D([at([x, y, DIAL_TOP + 0.3])], { size: 0.9, tone: "hi" }));
    put([x, y, 0], `<g data-tip="years">${out.join("")}</g>`);
  }

  // ── 온도계 판 ──
  {
    const out = [];
    out.push(S(k.slabOf({ x: TH.x - 4, y: TH.y - 6, w: TH.w + 8, d: TH.d + 10, r: 1 }, 0, 3, P, 2, 0.4), { tone: "lo" }));
    out.push(S(k.slabOf(TH, 3, TH_H, P, 2, 0.4), { tone: "mid" }));
    const face = TH.y + TH.d;
    const cx = TH.x + 5;
    const z0 = 12, z1 = TH_H - 6;
    const tz = (c) => z0 + 4 + ((z1 - z0 - 4) * c) / 45;
    const minor = [], major = [];
    for (let c = 0; c <= 45; c += 5) (c % 15 === 0 ? major : minor).push(k.segment([cx + 2.2, face, tz(c)], [cx + (c % 15 === 0 ? 6 : 4.2), face, tz(c)], P));
    out.push(L(minor.join(""), { tone: "lo", free: "end" }), L(major.join(""), { tone: "mid", free: "end" }));
    for (const c of [0, 15, 30, 45]) out.push(k.faceTextSvg(k.sideMatrix([cx + 7, face], tz(c) - 1, P, "left"), String(c), { size: 2.4, tone: "lo" }));
    out.push(k.faceTextSvg(k.sideMatrix([TH.x + 2, face], TH_H - 2.5, P, "left"), "SUMMER °C", { size: 2.2, tone: "mid" }));
    out.push(S(k.cylinder(cx, face + 1.6, 1.6, z0 + 3.4, z1 - z0 - 3.4, P, 14), { tone: "hi", crease: "none" }));
    out.push(`<g class="mercury" data-part="mercury">${S(k.cylinder(cx, face + 1.6, 0.8, z0 + 2, 10, P, 12), { tone: "mid", crease: "none" })}</g>`);
    out.push(`<g class="mercury">${S(G.sphereOf([cx, face + 1.6, z0 + 1.6], 2.6, P), { tone: "mid" })}</g>`);
    out.push(D([[TH.x + 2, face, 6], [TH.x + TH.w - 2, face, 6], [TH.x + 2, face, TH_H], [TH.x + TH.w - 2, face, TH_H]].map((p) => at([p[0], p[1], p[2] - 1])), { size: 0.45 }));
    put([TH.x + TH.w / 2, TH.y, 0], `<g data-tip="thermo">${out.join("")}</g>`);
    var THERMO = { cx, y: face + 1.6, z0: z0 + 2, tz0: z0 + 4, tzK: (z1 - z0 - 4) / 45 };
  }

  const svg = k.figureSvg({
    width: CASK_W,
    height: CASK_H,
    label: "더니지 숙성고. 뒤쪽에 오크통이 두 단으로 쌓여 있고, 앞에는 머리가 유리로 된 전시용 통이 받침목 위에 놓여 있습니다. 통 머리 안으로 남은 술의 높이와 안쪽 탄화층이 보입니다. 오른쪽에 숙성 연수 다이얼과 여름 온도계가 있습니다.",
    body: [base, ...sc.finish()],
  });
  return { svg, config: { P, variants, DIAL, DIAL_R, DIAL_TOP, SWEEP, SWEEP_FROM, YEARS_MAX, THERMO, vx, vy } };
}
