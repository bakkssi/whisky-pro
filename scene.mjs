// 그림마다 쓰는 공통 도우미: 투영 P를 받아 그리기 함수와 그릴 목록(painter's order)을 만든다.
import * as k from "./kit/iso-kit.mjs";
import * as G from "./kit/lathe.mjs";
import { tubePieces, tubeSvg } from "./kit/tube.mjs";

export function scene(P) {
  const items = [];
  const at = (p) => k.iso(p, P);
  const depth = (p) => k.depthOf(p, P);
  const S = (paths, style) => k.solidSvg(paths, style);
  const L = (d, style) => k.lineSvg(d, style);
  const D = (points, style) => k.dotsSvg(points, style);
  const up = (x, y, z) => G.frameAlong([x, y, z], [0, 0, 1]);
  const put = (point, svg, bias = 0) => items.push({ key: depth(point) + bias, svg });
  const halo = (x, y, r, blur = 5) => `<path class="iso-halo" d="${k.haloOf({ x: x - r, y: y - r, w: r * 2, d: r * 2, r }, 0, 1, P)}" style="filter:blur(${blur}px)"/>`;
  const pipeInto = (points, r, bend, list, tone = "hi", cls = "") => {
    const route = G.fillet(points, bend, 9, { P, tube: r });
    for (const piece of tubePieces(route, r, P, { maxLength: 400 })) list.push(cls ? `<g class="${cls}">${tubeSvg(piece, { tone })}</g>` : tubeSvg(piece, { tone }));
  };
  const pipe = (points, r, bend, tone = "hi", bias = 0, cls = "") => {
    const route = G.fillet(points, bend, 9, { P, tube: r });
    for (const piece of tubePieces(route, r, P, { maxLength: 10 })) put(piece.mid, cls ? `<g class="${cls}">${tubeSvg(piece, { tone })}</g>` : tubeSvg(piece, { tone }), bias);
  };
  // 받침판: 발, 홈, 모서리 나사, 앞쪽 눈금자, 이름판
  const plate = (PLATE, { h = 12, foot = 5, strip = null, label = null } = {}) => {
    const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -h - foot, h, P)}"/>`];
    const feet = k.corners(PLATE, 22).sort((a, b) => depth([...a, 0]) - depth([...b, 0]));
    for (const [x, y] of feet) {
      out.push(S(k.cylinder(x, y, 8, -h - foot, 1.6, P, 28), { tone: "lo" }));
      out.push(S(k.cylinder(x, y, 6, -h - foot + 1.6, foot - 1.6, P, 28), { tone: "mid" }));
    }
    out.push(S(k.slabOf(PLATE, -h, h, P, 8, 1.6), { tone: "mid", inner: L(k.sideSeam(PLATE, -h + 4, P), { tone: "faint" }) }));
    out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
    const screws = k.corners(PLATE, 10);
    out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.4, 0, P, 16)).join(""), { tone: "lo" }));
    out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.55 }));
    if (strip) {
      out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
      const ticks = k.topTicks(strip.x + 5, strip.x + strip.w - 5, 5, 5, strip.y + 0.8, 0.6, [2, 3.8], P);
      out.push(L(ticks.minor, { tone: "lo", free: true }), L(ticks.major, { tone: "mid", free: true }));
      out.push(D([at([strip.x + 2.2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2.2, strip.y + 3.5, 0.6])], { size: 0.45 }));
    }
    if (label) {
      out.push(S(k.slabOf(label, 0, 1.4, P, 3, 0.4), { tone: "mid" }));
      out.push(L(k.planOutline(k.insetPlan(label, 2.5), 1.4, P, 3), { tone: "faint" }));
      out.push(k.faceTextSvg(k.topMatrix([label.x + 6, label.y + 9], 1.4, P, "x"), label.text, { size: 4.2, tone: "mid" }));
      [15, 19, 23].forEach((y, i) => out.push(L(k.lineOnTop([label.x + 6, label.y + y - 2], [label.x + 6 + [36, 30, 22][i] * (label.w / 52), label.y + y - 2], 1.4, P), { tone: "lo", free: true })));
      out.push(D(k.corners(label, 2.2).map(([x, y]) => at([x, y, 1.4])), { size: 0.45 }));
    }
    return out.join("");
  };
  const finish = () => items.sort((a, b) => a.key - b.key).map((i) => i.svg);
  return { k, G, P, items, at, depth, S, L, D, up, put, halo, pipe, pipeInto, plate, finish };
}
