// Fig 3 · 몰팅과 피트 가마: 앞이 트인 가마, 발아 바닥, 증류소별 몰트 샘플 병, 페놀 ppm 다이얼
import * as k from "./kit/iso-kit.mjs";
import { scene } from "./scene.mjs";
import { PEATS, PPM_MAX } from "./model.mjs";

export const PEAT_W = 960, PEAT_H = 560;
const PLATE = { x: -205, y: -84, w: 410, d: 156, r: 10 };
const KILN = { x: -165, y: -72, w: 74, d: 70, r: 1.5 };
const FURN_H = 26, FLOOR_Z = 26, BED_H = 5, WALL_H = 44;
const ROOF_Z = FLOOR_Z + 2 + WALL_H;
const DIAL = [-40, 34], DIAL_R = 21, DIAL_Z = 22, DIAL_H = 5, DIAL_TOP = DIAL_Z + DIAL_H;
const SWEEP = Math.PI * 1.5, SWEEP_FROM = -Math.PI * 0.75;
const STAND = { x: 6, y: -70, w: 184, d: 66, r: 2 };
const STEP_D = 22, STEP_Z = [30, 20, 10];
const JAR_R = 7.4, JAR_H = 17;
export const ppmA = (ppm) => SWEEP_FROM + SWEEP * Math.sqrt(Math.max(0, Math.min(PPM_MAX, ppm)) / PPM_MAX);

export function buildPeat() {
  const P = k.fitProjection([...k.boxCorners(PLATE, -17, 0), [KILN.x, KILN.y, ROOF_Z + 26], [STAND.x, STAND.y, STEP_Z[0] + JAR_H + 6]], PEAT_W, PEAT_H, { pad: 24, azimuth: 52 });
  const sc = scene(P);
  const { S, L, D, G, at, up, put, halo } = sc;
  const base = sc.plate(PLATE, { strip: { x: -100, y: PLATE.y + PLATE.d - 13, w: 260, d: 7, r: 1 }, label: { x: -196, y: 40, w: 56, d: 24, r: 2, text: "MALT FLOOR" } });
  const seeded = (seed) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

  // ── 가마: 아궁이(돌), 타공 바닥 + 몰트 층, 뒤·왼쪽 벽, 앞 기둥, 탑 지붕 ──
  {
    const out = [halo(KILN.x + KILN.w / 2, KILN.y + KILN.d / 2, 38, 7)];
    const seams = [];
    for (let z = 5; z < FURN_H; z += 5) seams.push(k.sideSeam(KILN, z, P, 2));
    out.push(`<g data-tip="furnace"><g class="stone">${S(k.slabOf(KILN, 0, FURN_H, P, 2, 0.5), { tone: "mid", inner: L(seams.join(""), { tone: "faint" }) })}</g>`);
    // 아궁이 입구(앞면)와 불빛
    const fy = KILN.y + KILN.d + 0.05;
    const mouth = [[KILN.x + 22, fy, 3], [KILN.x + 52, fy, 3], [KILN.x + 52, fy, 15], [KILN.x + 37, fy, 19], [KILN.x + 22, fy, 15]].map(at);
    out.push(`<path class="mouth" d="${k.pathOf(mouth, true)}"/>`);
    out.push(`<path class="fire" data-part="fire" d="${k.pathOf([[KILN.x + 24, fy, 3], [KILN.x + 50, fy, 3], [KILN.x + 47, fy, 9], [KILN.x + 41, fy, 7], [KILN.x + 37, fy, 13], [KILN.x + 33, fy, 7.5], [KILN.x + 28, fy, 10]].map(at), true)}"/>`);
    out.push(L(k.pathOf(mouth, true), { tone: "mid" }));
    out.push(`</g>`);
    // 타공 바닥
    const fl = k.insetPlan(KILN, -1.5);
    out.push(`<g data-tip="bed">${S(k.slabOf(fl, FLOOR_Z, 2, P, 2, 0.3), { tone: "mid" })}`);
    // 몰트 층 + 낟알
    const bed = k.insetPlan(KILN, 2);
    out.push(`<g class="malt">${S(k.slabOf(bed, FLOOR_Z + 2, BED_H, P, 1.5, 0.3), { tone: "mid", crease: "none" })}</g>`);
    const rnd = seeded(11);
    const grains = [];
    for (let i = 0; i < 260; i++) grains.push(at([bed.x + 2 + rnd() * (bed.w - 4), bed.y + 2 + rnd() * (bed.d - 4), FLOOR_Z + 2 + BED_H]));
    out.push(`<g class="grain-dots">${D(grains, { size: 0.42 })}</g></g>`);
    // 뒤·왼쪽 벽 (앞과 오른쪽은 잘라 냄)
    const wseams = (plan) => [12, 24, 36].map((z) => k.sideSeam(plan, FLOOR_Z + 2 + z, P, 1)).join("");
    const back = { x: KILN.x, y: KILN.y - 3, w: KILN.w, d: 3, r: 0.4 };
    const left = { x: KILN.x - 3, y: KILN.y - 3, w: 3, d: KILN.d + 3, r: 0.4 };
    out.push(`<g data-tip="kiln">`);
    out.push(`<g class="stone">${S(k.slabOf(back, FLOOR_Z, WALL_H + 2, P, 1, 0.3), { tone: "mid", inner: L(wseams(back), { tone: "faint" }) })}</g>`);
    out.push(`<g class="stone">${S(k.slabOf(left, FLOOR_Z, WALL_H + 2, P, 1, 0.3), { tone: "mid", inner: L(wseams(left), { tone: "faint" }) })}</g>`);
    // 앞 기둥 셋
    for (const [px, py] of [[KILN.x + KILN.w - 3, KILN.y - 3], [KILN.x + KILN.w - 3, KILN.y + KILN.d - 3], [KILN.x - 3, KILN.y + KILN.d - 3]]) out.push(S(k.slabOf({ x: px, y: py, w: 3, d: 3, r: 0.4 }, FLOOR_Z + 2, WALL_H, P, 1, 0.2), { tone: "mid" }));
    // 탑 지붕
    let z = ROOF_Z;
    [[-4, 3], [3, 4], [9, 4], [15, 4], [20, 3]].forEach(([inset, h]) => { out.push(S(k.slabOf(k.insetPlan(KILN, inset), z, h, P, 2, 0.4), { tone: "hi" })); z += h; });
    const vent = k.insetPlan(KILN, 22);
    out.push(S(k.slabOf(vent, z, 9, P, 1.5, 0.3), { tone: "hi", inner: L([2, 4.5, 7].map((dz) => k.sideSeam(vent, z + dz, P, 1.5)).join(""), { tone: "lo" }) }));
    out.push(S(k.slabOf(k.insetPlan(KILN, 19.5), z + 9, 1.8, P, 2, 0.3), { tone: "hi" }));
    out.push(S(k.slabOf(k.insetPlan(KILN, 24), z + 10.8, 2.6, P, 1.5, 0.3), { tone: "hi" }));
    out.push(`</g>`);
    put([KILN.x + KILN.w / 2, KILN.y + KILN.d / 2, 0], out.join(""));
    var VENT_Z = z + 13.4;
  }
  // 이탄 벽돌 더미 (아궁이 앞)
  {
    const out = [];
    const rnd = seeded(5);
    const x0 = KILN.x + KILN.w + 8, y0 = KILN.y + KILN.d - 26;
    const bricks = [];
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4 - row; i++) bricks.push({ x: x0 + i * 7 + row * 3.5, y: y0 + rnd() * 2, z: row * 4 });
    bricks.sort((a, b) => sc.depth([a.x, a.y, a.z]) - sc.depth([b.x, b.y, b.z]));
    for (const b of bricks) out.push(`<g class="peat">${S(k.slabOf({ x: b.x, y: b.y, w: 6.4, d: 14, r: 0.8 }, b.z, 4, P, 1, 0.4), { tone: "mid" })}</g>`);
    put([x0 + 12, y0 + 7, 0], `<g data-tip="peat">${out.join("")}</g>`);
  }
  // 발아 바닥 + 삽(실)
  {
    const fl = { x: -186, y: 6, w: 96, d: 26, r: 1.5 };
    const out = [`<g class="malt">${S(k.slabOf(fl, 0, 2.6, P, 1.5, 0.4), { tone: "mid", crease: "none" })}</g>`];
    const rnd = seeded(3);
    const g = [];
    for (let i = 0; i < 300; i++) g.push(at([fl.x + 1.5 + rnd() * (fl.w - 3), fl.y + 1.5 + rnd() * (fl.d - 3), 2.6]));
    out.push(`<g class="grain-dots">${D(g, { size: 0.4 })}</g>`);
    // 고랑 (갈퀴 자국)
    const furrows = [];
    for (let i = 1; i < 4; i++) furrows.push(k.lineOnTop([fl.x + 1.2, fl.y + (fl.d * i) / 4], [fl.x + fl.w - 1.2, fl.y + (fl.d * i) / 4], 2.6, P));
    out.push(L(furrows.join(""), { tone: "lo", free: true }));
    put([fl.x + fl.w / 2, fl.y + fl.d / 2, 0], `<g data-tip="floor">${out.join("")}</g>`, -6);
    const shiel = [];
    shiel.push(`<g class="oak-beam">${S(k.slabOf({ x: -100, y: 38, w: 14, d: 11, r: 1 }, 0, 1.2, P, 1, 0.3), { tone: "mid" })}</g>`);
    sc.pipeInto([[-93, 43.5, 1.2], [-60, 43.5, 4.4]], 0.9, 3, shiel, "mid", "oak-beam");
    put([-80, 44, 0], `<g data-tip="shiel">${shiel.join("")}</g>`);
  }

  // ── 샘플 진열대: 3단, 뒤로 갈수록 높고 피트가 강하다 ──
  const rows = [[0, 1, 2], [3, 4, 5], [6, 7, 8, 9]].reverse(); // 뒤 → 앞
  const jars = [];
  {
    const out = [];
    for (let s = 0; s < 3; s++) {
      const plan = { x: STAND.x, y: STAND.y + s * STEP_D, w: STAND.w, d: STEP_D, r: 1.5 };
      out.push(`<g class="oak-beam">${S(k.slabOf(plan, 0, STEP_Z[s], P, 1.5, 0.4), { tone: "mid" })}</g>`);
    }
    put([STAND.x + STAND.w / 2, STAND.y + STAND.d / 2, 0], `<g data-tip="stand">${out.join("")}</g>`, -40);
    rows.forEach((idx, s) => {
      const z0 = STEP_Z[s];
      const yc = STAND.y + s * STEP_D + STEP_D / 2 - 1.5;
      const gap = STAND.w / idx.length;
      idx.forEach((pi, j) => {
        const x = STAND.x + gap * (j + 0.5);
        jars.push({ pi, x, y: yc, z0, s });
      });
    });
    for (const J of jars) {
      const p = PEATS[J.pi];
      const out = [];
      const face = STAND.y + J.s * STEP_D + STEP_D;
      out.push(k.faceTextSvg(k.sideMatrix([J.x, face], J.z0 - 5.4, P, "left"), p.ko, { size: 3.2, tone: "mid", anchor: "middle" }));
      out.push(k.faceTextSvg(k.sideMatrix([J.x, face], J.z0 - 9.4, P, "left"), `${p.ppm} ppm`, { size: 2.6, tone: "lo", anchor: "middle" }));
      out.push(S(k.cylinder(J.x, J.y, JAR_R + 0.8, J.z0, 1.2, P, 32), { tone: "mid" }));
      out.push(`<g class="malt">${S(k.cylinder(J.x, J.y, JAR_R - 0.5, J.z0 + 1.2, JAR_H * 0.62, P, 32), { tone: "mid", crease: "none" })}</g>`);
      const rnd = seeded(20 + J.pi);
      const g = [];
      for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * (JAR_R - 1.4); g.push(at([J.x + Math.cos(a) * r, J.y + Math.sin(a) * r, J.z0 + 1.2 + JAR_H * 0.62])); }
      out.push(`<g class="grain-dots">${D(g, { size: 0.36 })}</g>`);
      const glass = k.cylinder(J.x, J.y, JAR_R, J.z0 + 1.2, JAR_H, P, 36);
      out.push(`<g class="jar-glass">${L(glass.outline, { tone: "hi" })}</g>`);
      out.push(L(k.ring(J.x, J.y, JAR_R, J.z0 + 1.2 + JAR_H, P, 36), { tone: "hi" }));
      out.push(S(k.cylinder(J.x, J.y, JAR_R + 0.6, J.z0 + 1.2 + JAR_H, 3, P, 32, 0.3), { tone: "mid" }));
      out.push(L(k.knurl(J.x, J.y, JAR_R + 0.6, J.z0 + 2.4 + JAR_H, J.z0 + 4 + JAR_H, 40, P, 0.3), { tone: "lo" }));
      put([J.x, J.y, J.z0], `<g class="sample" data-tip="jar" data-i="${J.pi}" data-peat="${p.id}">${out.join("")}</g>`);
    }
  }

  // ── 페놀 ppm 다이얼 (제곱근 눈금) ──
  {
    const [x, y] = DIAL;
    const out = [];
    out.push(S(k.cylinder(x, y, 11, 0, 3, P, 32, 0.5), { tone: "mid" }));
    out.push(D(G.dotsOf(up(x, y, 3), 0, 8.6, 6, P, { all: true }), { size: 0.45 }));
    out.push(S(k.cylinder(x, y, 3, 3, DIAL_Z - 3, P, 18), { tone: "mid", crease: "none" }));
    out.push(S(k.cylinder(x, y, DIAL_R, DIAL_Z, DIAL_H, P, 72, 0.7), { tone: "hi", crease: "lo" }));
    out.push(L(k.knurl(x, y, DIAL_R, DIAL_TOP - 2.4, DIAL_TOP, 90, P, 0.3), { tone: "lo" }));
    out.push(L(k.ring(x, y, DIAL_R - 1.8, DIAL_TOP, P, 72), { tone: "lo" }));
    const minor = [], major = [];
    const MAJ = [0, 10, 50, 100, 200, 300];
    for (const v of [0, 5, 10, 20, 30, 40, 50, 60, 70, 80, 100, 150, 200, 250, 300]) {
      const a = ppmA(v), big = MAJ.includes(v);
      const r0 = DIAL_R - 1.8, r1 = r0 - (big ? 2.8 : 1.5);
      (big ? major : minor).push(k.lineOnTop([x + Math.sin(a) * r0, y - Math.cos(a) * r0], [x + Math.sin(a) * r1, y - Math.cos(a) * r1], DIAL_TOP, P));
      if (big) out.push(k.faceTextSvg(k.topMatrix([x + Math.sin(a) * (r1 - 3.2), y - Math.cos(a) * (r1 - 3.2) + 0.9], DIAL_TOP, P, "x"), String(v), { size: 2.2, tone: "lo", anchor: "middle" }));
    }
    out.push(L(minor.join(""), { tone: "lo" }), L(major.join(""), { tone: "mid" }));
    out.push(k.faceTextSvg(k.topMatrix([x, y + 9], DIAL_TOP, P, "x"), "PHENOL ppm", { size: 2.4, tone: "lo", anchor: "middle" }));
    out.push(L(k.ring(x, y, 1.7, DIAL_TOP, P, 16), { tone: "mid" }));
    out.push(`<path data-part="ppm-needle" class="iso-line" data-tone="lit" data-free="" d="" style="stroke-width:1.3"/>` + D([at([x, y, DIAL_TOP + 0.3])], { size: 1, tone: "hi" }));
    put([x, y, 0], `<g data-tip="dial">${out.join("")}</g>`);
  }

  const svg = k.figureSvg({
    width: PEAT_W,
    height: PEAT_H,
    label: "몰팅 작업장. 왼쪽 뒤에 앞이 트인 피트 가마가 있고 아궁이에서 이탄이 타며, 위층 타공 바닥에 맥아가 깔려 있습니다. 앞에는 보리를 싹 틔우는 발아 바닥과 나무 삽, 가운데에 페놀 ppm 다이얼, 오른쪽에 증류소 열 곳의 몰트 샘플 병이 3단 진열대에 놓여 있습니다.",
    body: [base, ...sc.finish()],
  });
  return {
    svg,
    config: { P, DIAL, DIAL_R, DIAL_TOP, SWEEP, SWEEP_FROM, PPM_MAX, KILN, BED_Z: FLOOR_Z + 2 + BED_H, ROOF_Z, VENT_Z },
  };
}
