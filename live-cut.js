// Fig 1 · 증류 컷. iso-kit 함수와 model.mjs(abvAt, cutStats …), CUT_CFG가 앞에 인라인된다.
const C = CUT_CFG;
const P = C.P;
const stage = document.getElementById("cut-stage");
const svg = stage.querySelector("svg");
const readout = stage.closest(".iso-plate").querySelector("[data-readout]");
const info = document.getElementById("cut-info");
const q = (s) => svg.querySelector(s);
const spout = q('[data-part="spout"]');
const tip = q('[data-part="spout-tip"]');
const hydro = q('[data-part="safe-hydro"]');
const band = q('[data-part="heart-band"]');
const cutS = q('[data-part="cut-start"]');
const cutE = q('[data-part="cut-end"]');
const marker = q('[data-part="marker"]');
const boil = q('[data-part="boil"]');
const funnels = [...svg.querySelectorAll("[data-funnel]")];
const levels = [...svg.querySelectorAll("[data-level]")].map((g) => ({ g, fill: g.querySelector(".iso-fill"), shades: [...g.querySelectorAll(".iso-shade")], top: g.querySelector(".iso-top"), edge: g.querySelector(".iso-edge") }));
const still = matchMedia("(prefers-reduced-motion: reduce)");
const startIn = document.getElementById("cut-start");
const endIn = document.getElementById("cut-end");
const playBtn = document.getElementById("cut-play");
const chips = [...document.querySelectorAll("[data-cut]")];

const face = C.BOARD_FACE;
const cx = (t) => C.CHART.x0 + (C.CHART.x1 - C.CHART.x0) * t;
const cz = (a) => C.CHART.z0 + a * C.CHART.k;
const pt = (p) => iso(p, P);
const fmt = (p) => p[0].toFixed(1) + " " + p[1].toFixed(1);

let cut = { ...CUTS[0] };
let t = 0, hold = 0, playing = !still.matches, visible = true, frame = 0, last = 0;
const angOf = (i) => Math.atan2(C.FUN[i][1] - C.PIV[1], C.FUN[i][0] - C.PIV[0]);
const lenOf = (i) => Math.hypot(C.FUN[i][1] - C.PIV[1], C.FUN[i][0] - C.PIV[0]);
let ang = angOf(0);

function drawChart() {
  const s = cutStats(cut.start, cut.end);
  const pts = [[cx(s.t0), face, cz(0)]];
  for (let i = 0; i <= 30; i++) { const u = s.t0 + ((s.t1 - s.t0) * i) / 30; pts.push([cx(u), face, cz(abvAt(u))]); }
  pts.push([cx(s.t1), face, cz(0)]);
  band.setAttribute("d", "M" + pts.map((p) => fmt(pt(p))).join("L") + "Z");
  cutS.setAttribute("d", segment([cx(0), face, cz(cut.start)], [cx(1), face, cz(cut.start)], P));
  cutE.setAttribute("d", segment([cx(0), face, cz(cut.end)], [cx(1), face, cz(cut.end)], P));
}

function levelTo(i, h) {
  const L = levels[i];
  const a = Math.atan2(C.vy, C.vx) + (i === 0 ? 0.55 : -0.55);
  const [x, y] = C.R[i];
  const tx = x + Math.cos(a) * (C.RR + 3.4), ty = y + Math.sin(a) * (C.RR + 3.4);
  const p = cylinder(tx, ty, 1.1, C.R_Z + 3, Math.max(0.4, h), P, 14);
  L.fill.setAttribute("d", p.fill);
  L.shades.forEach((s, k) => s.setAttribute("d", p.shades[k] || ""));
  L.top.setAttribute("d", p.top);
  L.edge.setAttribute("d", p.outline);
}

function draw() {
  const abv = abvAt(t);
  const phase = phaseOf(t, cut.start, cut.end);
  const want = phase === "heart" ? 1 : 0;
  const len = lenOf(0);
  const a0 = angOf(0), a1 = angOf(1);
  const target = want ? a1 : a0;
  ang = still.matches ? target : ang + (target - ang) * 0.14;
  const from = [C.PIV[0], C.PIV[1], C.PIV[2] + 1.5];
  const to = [C.PIV[0] + Math.cos(ang) * len, C.PIV[1] + Math.sin(ang) * len, C.FUN_Z + 2];
  spout.setAttribute("d", segment(from, to, P));
  tip.setAttribute("transform", translateAlong(P, [to[0] - C.FUN[0][0], to[1] - C.FUN[0][1], 0]));
  funnels.forEach((f, i) => f.toggleAttribute("data-on", i === want));
  // 알코올이 많을수록 가볍다 → 비중계가 깊이 가라앉는다
  hydro.setAttribute("transform", translateAlong(P, [0, 0, C.SAFE_Z + 10 - (abv - 40) * 0.11]));
  // 리시버 레벨
  const s = cutStats(cut.start, cut.end);
  const heart = Math.max(0, Math.min(t, s.t1) - s.t0);
  const feints = Math.min(t, s.t0) + Math.max(0, t - s.t1);
  levelTo(0, (C.R_H - 7) * Math.min(1, feints / 0.75));
  levelTo(1, (C.R_H - 7) * Math.min(1, heart / 0.5));
  const m = pt([cx(t), face, cz(abv)]);
  marker.setAttribute("cx", m[0].toFixed(1));
  marker.setAttribute("cy", m[1].toFixed(1));
  marker.dataset.phase = phase;
  boil.style.opacity = t > 0 && t < 1 ? 1 : 0.2;
  const text = `run ${Math.round(t * 100)}% · ${abv.toFixed(1)}% ABV · ${PHASES[phase].en}`;
  if (readout.textContent !== text) readout.textContent = text;
  if (phase !== draw.phase) { draw.phase = phase; renderPhase(phase); }
}

function tick(time) {
  const dt = last ? Math.min((time - last) / 1000, 1 / 20) : 1 / 60;
  last = time;
  if (playing) {
    if (hold > 0) { hold -= dt; if (hold <= 0) t = 0; }
    else { t += dt / 16; if (t >= 1) { t = 1; hold = 2.2; } }
  }
  draw();
  frame = visible && (playing || Math.abs(ang - (phaseOf(t, cut.start, cut.end) === "heart" ? angOf(1) : angOf(0))) > 0.002) ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "80px 0px" }).observe(stage);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const phaseBox = document.getElementById("cut-phase");
function renderPhase(phase) {
  const p = PHASES[phase];
  phaseBox.dataset.phase = phase;
  phaseBox.innerHTML = `<span class="ph-tag">${p.en}</span><b>${esc(p.ko)}</b><p>${esc(p.smell)}. ${esc(p.why)}</p><small>${esc(p.to)}</small>`;
}
function renderInfo() {
  const s = cutStats(cut.start, cut.end);
  const pc = (v) => Math.round(v * 100);
  const preset = CUTS.find((c) => c.start === cut.start && c.end === cut.end);
  info.innerHTML = `
    <div class="info-head"><div>
      <p class="info-region">SPIRIT CUT · ${cut.start}% → ${cut.end}%</p>
      <h2>${esc(preset ? preset.ko : "직접 정한 컷")}</h2>
      <p class="info-tag">${esc(preset ? preset.note : "슬라이더로 정한 컷이에요. 하트를 넓힐수록 양은 늘고, 향은 무거워져요.")}</p>
    </div></div>
    <div class="facts facts-4">
      <div class="fact"><span>하트 비율</span><b>${pc(s.heart)}%</b><div class="meter heart"><i style="width:${pc(s.heart)}%"></i></div><small>증류 시간 기준</small></div>
      <div class="fact"><span>하트 평균 도수</span><b>${s.abv.toFixed(1)}%</b><small>= 뉴메이크 도수</small></div>
      <div class="fact"><span>헤드 · 테일</span><b>${pc(s.heads)}% · ${pc(s.tails)}%</b><small>다음 증류에 재투입</small></div>
      <div class="fact"><span>통에 넣기 전</span><b>${s.abv > 63.5 ? "물로 63.5%까지" : "그대로"}</b><small>스카치 흔한 입통 도수</small></div>
    </div>
    <div class="cols">
      <div><h3>이 컷의 맛</h3><ul class="notes">${(preset ? preset.taste : ["직접 맛보기"]).map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div>
      <div><h3>두 번의 증류</h3><ul class="list"><li>워시 (발효액) <b>약 8%</b></li><li>→ 워시 스틸: 로우 와인 <b>약 21~23%</b></li><li>→ 스피릿 스틸 (+ 지난 페인트): 하트 <b>약 68~72%</b></li></ul></div>
      <div><h3>컷을 움직이면</h3><ul class="list"><li>시작을 늦추면 → 날카로운 용제 향이 줄어요</li><li>끝을 늦추면 → 기름지고, 피트 연기가 더 실려요</li><li>하트가 좁을수록 → 한 번에 얻는 양이 줄어요</li></ul></div>
    </div>
    <p class="rule"><b>왜 세이프에 자물쇠가?</b> 19세기 영국 세관은 증류업자가 술을 몰래 빼돌리지 못하게 세이프를 잠갔어요. 그래서 스틸맨은 유리 너머로 도수를 보고, 손잡이로 주둥이만 돌려 컷을 정해요.</p>`;
}

function setCut(start, end, fromPreset) {
  cut = { start, end };
  if (startIn.value != start) startIn.value = start;
  if (endIn.value != end) endIn.value = end;
  document.getElementById("cut-start-v").textContent = start + "%";
  document.getElementById("cut-end-v").textContent = end + "%";
  chips.forEach((c) => { const p = CUTS.find((x) => x.id === c.dataset.cut); c.setAttribute("aria-pressed", String(p.start === start && p.end === end)); });
  drawChart();
  renderInfo();
  draw.phase = null;
  if (fromPreset) window.WA.setSub("cut", fromPreset);
  run();
}
chips.forEach((c) => c.addEventListener("click", () => { const p = CUTS.find((x) => x.id === c.dataset.cut); setCut(p.start, p.end, p.id); }));
startIn.addEventListener("input", () => setCut(+startIn.value, Math.min(+endIn.value, +startIn.value - 3)));
endIn.addEventListener("input", () => setCut(Math.max(+startIn.value, +endIn.value + 3), +endIn.value));
const setPlay = (on) => { playing = on; playBtn.textContent = on ? "❚❚ 멈춤" : "▶ 증류 재생"; playBtn.setAttribute("aria-pressed", String(on)); run(); };
playBtn.addEventListener("click", () => setPlay(!playing));
// 기록판을 누르거나 끌면 그 시점으로
const scrub = (e) => {
  const r = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const x = vb.x + ((e.clientX - r.left) / r.width) * vb.width;
  const a = pt([cx(0), face, 0])[0], b = pt([cx(1), face, 0])[0];
  const u = (x - a) / (b - a);
  if (u < -0.05 || u > 1.05) return;
  t = Math.max(0, Math.min(1, u));
  hold = 0;
  setPlay(false);
};
let dragging = false;
band.closest("svg").addEventListener("pointerdown", (e) => { if (e.target.closest(".run-hit")) { dragging = true; scrub(e); } });
window.addEventListener("pointermove", (e) => { if (dragging) scrub(e); });
window.addEventListener("pointerup", () => { dragging = false; });
stage.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") { t = Math.min(1, t + 0.02); setPlay(false); e.preventDefault(); }
  if (e.key === "ArrowLeft") { t = Math.max(0, t - 0.02); setPlay(false); e.preventDefault(); }
  if (e.key === " ") { setPlay(!playing); e.preventDefault(); }
});
// 기록판 위의 투명한 누름 영역
{
  const corners = [[cx(0), face, cz(0)], [cx(1), face, cz(0)], [cx(1), face, cz(90)], [cx(0), face, cz(90)]].map(pt);
  const hit = document.createElementNS("http://www.w3.org/2000/svg", "path");
  hit.setAttribute("class", "run-hit");
  hit.setAttribute("d", "M" + corners.map(fmt).join("L") + "Z");
  marker.after(hit);
}

window.WA.tips(stage, document.getElementById("cut-tip"), {
  still: () => ["스피릿 스틸 (2차 증류기)", "증류", "1차 증류한 로우 와인(약 21~23%)과 지난번 헤드·테일을 함께 다시 끓여요. 목이 길고 가늘수록 무거운 성분이 덜 올라와요."],
  condenser: () => ["응축기", "증류", "구리관 다발 사이로 찬물이 흘러 알코올 증기를 다시 액체로 식혀요."],
  safe: () => ["스피릿 세이프", "컷", `유리 상자 안에서 도수를 보며 주둥이를 돌려 받을 곳을 정해요. 지금 하트 컷은 ${cut.start}% → ${cut.end}%.`],
  feints: () => ["페인트 리시버", "헤드·테일", "하트가 아닌 앞부분(헤드)과 뒷부분(테일)을 모아요. 버리지 않고 다음 증류에 섞어 넣어요."],
  spirit: () => ["스피릿 리시버", "하트", `하트만 모이는 통이에요. 평균 도수는 약 ${cutStats(cut.start, cut.end).abv.toFixed(1)}%.`],
  board: () => ["증류 기록판", "도수 변화", "가로는 증류 시간, 세로는 흘러나오는 술의 도수예요. 점선 두 개가 하트 시작과 끝. 끌어서 시점을 옮길 수 있어요."],
});

const start = CUTS.find((c) => c.id === window.WA.sub("cut")) || CUTS[0];
setCut(start.start, start.end);
setPlay(playing);
draw();
