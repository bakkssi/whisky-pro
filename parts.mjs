// 여러 그림이 함께 쓰는 부품: 위아래 단면이 다른 입체(loft), 병, 액체 층.
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";

const pathOf = k.pathOf;

// 바닥 링 A(zA)에서 위 링 B(zB)로 이어지는 입체. 두 링은 점 개수가 같고 같은 방향이어야 한다.
export function loft(ringA, zA, ringB, zB, P, { cap = true } = {}) {
  const n = ringA.length;
  const A = ringA.map(([x, y]) => [x, y, zA]);
  const B = ringB.map(([x, y]) => [x, y, zB]);
  const V = G.viewOf(P);
  const shades = [[], [], [], []];
  const visible = [];
  // 링이 반시계인지
  let area = 0;
  for (let i = 0; i < n; i++) area += ringA[i][0] * ringA[(i + 1) % n][1] - ringA[(i + 1) % n][0] * ringA[i][1];
  const sign = area > 0 ? 1 : -1;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const e1 = G.sub3(A[j], A[i]);
    const e2 = G.sub3(B[i], A[i]);
    let nrm = G.cross3(e1, e2);
    nrm = G.mul3(nrm, sign);
    const facing = G.dot3(G.unit3(nrm), V) > 1e-6;
    visible.push(facing);
    if (!facing) continue;
    const tone = Math.min(3, G.toneOf(nrm, P));
    shades[tone].push(pathOf([A[i], A[j], B[j], B[i]].map((p) => k.iso(p, P)), true));
  }
  const all = [...A, ...B].map((p) => k.iso(p, P));
  const hull = G.hullOf(all);
  const top = cap ? pathOf(B.map((p) => k.iso(p, P)), true) : "";
  // 윗면과 보이는 옆면이 만나는 선
  const crease = [];
  for (let i = 0; i < n; i++) if (visible[i]) crease.push(pathOf([B[i], B[(i + 1) % n]].map((p) => k.iso(p, P))));
  return { fill: pathOf(hull, true), outline: pathOf(hull, true), crease: crease.join(""), top, shades: shades.map((s) => s.join("")) };
}

export const circlePoints = (cx, cy, r, n) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});

// 둥근 모서리 삼각형 (꼭짓점 세 개)
export function roundTriangle(cx, cy, r, rc = 3, per = 8, turn = 0) {
  const pts = [];
  for (let c = 0; c < 3; c++) {
    const a = turn + (c / 3) * Math.PI * 2;
    const ccx = cx + Math.cos(a) * (r - 2 * rc);
    const ccy = cy + Math.sin(a) * (r - 2 * rc);
    for (let s = 0; s <= per; s++) {
      const t = a - Math.PI / 3 + ((2 * Math.PI) / 3) * (s / per);
      pts.push([ccx + rc * Math.cos(t), ccy + rc * Math.sin(t)]);
    }
  }
  return pts;
}

// 링의 각 점을 중심에서 반지름 r인 원 위의 같은 방향 점으로
const toCircle = (ring, cx, cy, r) => ring.map(([x, y]) => {
  const a = Math.atan2(y - cy, x - cx);
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
});
const grow = (ring, cx, cy, by) => ring.map(([x, y]) => {
  const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy) || 1;
  return [x + (dx / l) * by, y + (dy / l) * by];
});

const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);

// 병 하나. 바닥 중심 (x, y, z0). 반환: svg 문자열과 높이.
export function bottleSvg(spec, x, y, z0, P) {
  const s = spec.shape;
  const NR = 3.6; // 목 반지름
  const out = [];
  const at = (p) => k.iso(p, P);
  const F = G.frameAlong([x, y, z0], [0, 0, 1]);
  const bodyTop = z0 + s.h;
  const neckBase = bodyTop + s.shoulder;
  const neckTop = neckBase + s.neck;
  const labelA = z0 + s.h * 0.2;
  const labelB = z0 + s.h * 0.78;
  out.push(`<path class="iso-halo" d="${k.haloOf({ x: x - 12, y: y - 12, w: 24, d: 24, r: 12 }, z0, 1, P)}" style="filter:blur(4px)"/>`);
  const body = [];
  let ring = null;
  if (s.type === "round" || s.type === "decanter") {
    const r = s.r;
    const prof = s.type === "round"
      ? [[0, r - 0.8], [0.9, r, 1], [s.h, r, 1], [s.h + s.shoulder * 0.4, r * 0.84, 1], [s.h + s.shoulder * 0.8, r * 0.45, 1], [s.h + s.shoulder, NR, 1], [s.h + s.shoulder + s.neck, NR]]
      : [[0, r - 1.2], [1.2, r, 1], [s.h * 0.45, r + 0.6, 1], [s.h, r * 0.9, 1], [s.h + s.shoulder * 0.5, r * 0.6, 1], [s.h + s.shoulder, NR, 1], [s.h + s.shoulder + s.neck, NR]];
    body.push(S(G.solidOf(prof, F, P), { tone: "hi", crease: "none" }));
    if (spec.label) {
      const lr = s.type === "round" ? r + 0.15 : r + 0.7;
      const band = G.lathe([[labelA - z0, lr], [labelB - z0, lr]], F, P, { rims: "none", fill: "facets" });
      band.top = "";
      band.outline = G.arcOf(F, labelA - z0, lr, P) + G.arcOf(F, labelB - z0, lr, P);
      const lines = [0.38, 0.5, 0.6].map((t) => G.arcOf(F, labelA - z0 + (labelB - labelA) * t, lr + 0.02, P, { from: 0, to: Math.PI * 2 })).join("");
      body.push(`<g class="lbl">${S(band, { tone: "mid", crease: "none", inner: L(lines, { tone: "faint" }) })}</g>`);
    }
    if (s.type === "decanter") {
      // 어깨의 깎은 면(패싯) 느낌
      body.push(L(G.arcOf(F, s.h * 0.45, r + 0.62, P), { tone: "faint" }));
    }
  } else {
    if (s.type === "tri") ring = roundTriangle(x, y, s.r, 3.2, 8, Math.PI / 4);
    else ring = k.ringOf({ x: x - s.w / 2, y: y - s.d / 2, w: s.w, d: s.d, r: s.type === "flask" ? 3 : 3.4 }, 6);
    const bodyPaths = k.extrude(ring, z0, s.h, P, { convex: true, bevel: 0 });
    bodyPaths.top = "";
    body.push(S(bodyPaths, { tone: "hi", crease: "none" }));
    // 어깨: 두 단계 loft로 부드럽게
    const mid = ring.map(([px, py]) => [x + (px - x) * 0.72, y + (py - y) * 0.72]);
    const midR = toCircle(ring, x, y, NR + 0.4);
    const half = mid.map(([px, py], i) => [(px + midR[i][0]) / 2 + (px - x) * 0.05, (py + midR[i][1]) / 2 + (py - y) * 0.05]);
    body.push(S(loft(ring, bodyTop, mid, bodyTop + s.shoulder * 0.45, P, { cap: false }), { tone: "hi", crease: "none" }));
    body.push(S(loft(mid, bodyTop + s.shoulder * 0.45, half, bodyTop + s.shoulder * 0.8, P, { cap: false }), { tone: "hi", crease: "none" }));
    body.push(S(loft(half, bodyTop + s.shoulder * 0.8, toCircle(ring, x, y, NR), neckBase, P, { cap: false }), { tone: "hi", crease: "none" }));
    body.push(S(k.cylinder(x, y, NR, neckBase, s.neck, P, 24), { tone: "hi", crease: "none" }));
    if (spec.hex) body.push(hexPattern(spec, x, y, z0, labelA, P), hexPattern(spec, x, y, labelB - 2.6, bodyTop, P));
    if (spec.label) {
      const lring = grow(ring, x, y, 0.3);
      // 비스듬한 라벨(조니워커, 불렛): 화면 오른쪽으로 갈수록 올라간다
      const { sinA, cosA } = k.cameraOf(P);
      const tilt = spec.slant ? Math.tan((28 * Math.PI) / 180) : 0;
      const zOff = ([px, py]) => ((px - x) * sinA - (py - y) * cosA) * tilt;
      const lo = (t) => lring.map((p) => [p[0], p[1], labelA + (labelB - labelA) * t + zOff(p)]);
      const band = sideBand(lo(0), lo(1), P);
      const lines = [0.38, 0.5, 0.6].map((t) => visibleRun(lo(t), P)).join("");
      let extra = "";
      if (spec.border) extra = L([0.1, 0.9].map((t) => visibleRun(lo(t), P)).join(""), { tone: "hi", className: "lbl-border" });
      body.push(`<g class="lbl">${S(band, { tone: "mid", crease: "none", inner: L(lines, { tone: "faint" }) + extra })}</g>`);
    }
  }
  out.push(`<g class="btl">${body.join("")}</g>`);
  // 유리 하이라이트
  const [vx, vy] = k.towardViewer(P);
  const rr = s.type === "round" || s.type === "decanter" ? s.r : s.type === "tri" ? s.r * 0.6 : Math.min(s.w, s.d) / 2;
  const hl = [];
  for (let zz = z0 + 3; zz <= z0 + s.h * 0.18; zz += 1) hl.push(at([x + (vx * 0.45 + vy * 0.9) * rr, y + (vy * 0.45 - vx * 0.9) * rr, zz]));
  if (hl.length > 2) out.push(k.fadeLineSvg(hl, { fade: [1.5, 1.5], tone: "hi" }));
  // 목의 띠
  // 마개
  const cap = [];
  if (spec.capType === "cork") {
    cap.push(S(k.cylinder(x, y, NR + 0.5, neckTop, 1.4, P, 24), { tone: "mid" }));
    cap.push(S(k.cylinder(x, y, NR + 1.4, neckTop + 1.4, 5.5, P, 24, 0.4), { tone: "mid" }));
  } else if (spec.capType === "screw") {
    cap.push(S(k.cylinder(x, y, NR + 0.7, neckTop - 4, 6.5, P, 24, 0.4), { tone: "mid" }));
    cap.push(L(k.knurl(x, y, NR + 0.7, neckTop - 4, neckTop + 2.5, 22, P), { tone: "lo" }));
  } else if (spec.capType === "wax") {
    // 손으로 담근 빨간 왁스: 둥근 머리 + 목을 타고 흘러내린 방울들
    cap.push(S(G.solidOf([[0, NR + 1.1], [5.5, NR + 1.3, 1], [7.5, NR + 0.9, 1], [8.6, 1.2]], G.frameAlong([x, y, neckTop - 5.5], [0, 0, 1]), P), { tone: "mid" }));
    const face = Math.atan2(vy, vx);
    const drips = [];
    [[-1.25, 6, 0.9], [-0.75, 11, 1.1], [-0.3, 7.5, 1], [0.15, 15, 1.2], [0.6, 9, 1], [1.05, 12, 1.1], [1.45, 5.5, 0.8]].forEach(([da, len, w]) => {
      const a = face + da;
      const R = NR + 0.35;
      const edge = (side) => {
        const pts = [];
        for (let i = 0; i <= 10; i++) {
          const t = i / 10;
          const half = (w * (1 - 0.55 * t) + (t > 0.78 ? 0.7 * Math.sin(((t - 0.78) / 0.22) * Math.PI) : 0)) / R;
          const aa = a + side * half;
          pts.push(at([x + Math.cos(aa) * R, y + Math.sin(aa) * R, neckTop - 5 - len * t]));
        }
        return pts;
      };
      const left = edge(-1), right = edge(1).reverse();
      drips.push(k.pathOf([...left, ...right], true));
    });
    cap.push(`<path class="drip" d="${drips.join("")}"/>`);
  } else if (spec.capType === "crown") {
    cap.push(S(G.solidOf([[0, NR + 0.6], [2.5, NR + 2.4, 1], [5, NR + 2.6, 1], [6.5, NR + 1, 1], [8.5, 1.4, 1], [9, 0.6]], G.frameAlong([x, y, neckTop - 2], [0, 0, 1]), P), { tone: "mid" }));
    cap.push(D(G.dotsOf(G.frameAlong([x, y, neckTop - 2], [0, 0, 1]), 4, NR + 2.65, 12, P, { fade: [0.05, 0.4] }), { size: 0.6, tone: "hi" }));
  }
  if (spec.neck) out.push(`<g class="neck-band" style="--n:${spec.neck}">${S(k.cylinder(x, y, NR + 0.25, neckTop - 10, 4, P, 24), { tone: "mid", crease: "none" })}</g>`);
  out.push(`<g class="cap">${cap.join("")}</g>`);
  return { svg: out.join(""), top: neckTop + 6 };
}

// 위아래 두 3D 링 사이의 보이는 옆면만 (뚜껑 없음). 라벨처럼 몸통을 감싼 띠.
function sideBand(A, B, P) {
  const n = A.length;
  const V = G.viewOf(P);
  const shades = [[], [], [], []];
  const cx = A.reduce((s, p) => s + p[0], 0) / n, cy = A.reduce((s, p) => s + p[1], 0) / n;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const mx = (A[i][0] + A[j][0]) / 2 - cx, my = (A[i][1] + A[j][1]) / 2 - cy;
    const ex = A[j][0] - A[i][0], ey = A[j][1] - A[i][1];
    let nx = ey, ny = -ex;
    if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
    if (nx * V[0] + ny * V[1] <= 1e-6) continue;
    const tone = Math.min(3, G.toneOf([nx, ny, 0], P));
    shades[tone].push(k.pathOf([A[i], A[j], B[j], B[i]].map((p) => k.iso(p, P)), true));
  }
  const sh = shades.map((s) => s.join(""));
  return { fill: sh.join(""), shades: sh, top: "", crease: "", outline: visibleRun(A, P) + visibleRun(B, P) };
}
// 링 위에서 보는 사람 쪽을 향한 구간만 선으로
function visibleRun(R, P) {
  const n = R.length;
  const V = G.viewOf(P);
  const cx = R.reduce((s, p) => s + p[0], 0) / n, cy = R.reduce((s, p) => s + p[1], 0) / n;
  const facing = R.map((p, i) => {
    const q = R[(i + 1) % n];
    const mx = (p[0] + q[0]) / 2 - cx, my = (p[1] + q[1]) / 2 - cy;
    let nx = q[1] - p[1], ny = -(q[0] - p[0]);
    if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
    return nx * V[0] + ny * V[1] > 1e-6;
  });
  return G.runsOf(facing).map((run) => k.pathOf([...run, (run[run.length - 1] + 1) % n].map((i) => k.iso(R[i], P)))).join("");
}
// 가쿠빈의 거북 등껍질(육각형) 무늬: 보이는 두 면, 라벨 아래
function hexPattern(spec, x, y, z0, zTop, P) {
  const s = spec.shape;
  const r = 2.1;
  const paths = [];
  const hex = (u, v, toWorld) => {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const a = (Math.PI / 3) * i + Math.PI / 6;
      pts.push(k.iso(toWorld(u + r * Math.cos(a), v + r * Math.sin(a)), P));
    }
    paths.push(k.pathOf(pts));
  };
  const faces = [
    { half: s.d / 2, toWorld: (u, v) => [x + s.w / 2 + 0.05, y + u, v] },
    { half: s.w / 2, toWorld: (u, v) => [x + u, y + s.d / 2 + 0.05, v] },
  ];
  for (const f of faces) {
    let row = 0;
    for (let v = z0 + 3.2; v + r < zTop - 0.8; v += r * 1.5, row++) {
      for (let u = -f.half + 3.6 + (row % 2) * r * 0.866; u + r < f.half - 2.4; u += r * 1.732) hex(u, v, f.toWorld);
    }
  }
  return k.lineSvg(paths.join(""), { tone: "lo", className: "hex" });
}