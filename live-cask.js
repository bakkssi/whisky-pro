// Fig 2 · 숙성. iso-kit 함수, model.mjs, CASK_CFG가 앞에 인라인된다.
const C = CASK_CFG;
const P = C.P;
const stage = document.getElementById("cask-stage");
const svg = stage.querySelector("svg");
const readout = stage.closest(".iso-plate").querySelector("[data-readout]");
const info = document.getElementById("cask-info");
const view = document.querySelector('.view[data-view="cask"]');
const still = matchMedia("(prefers-reduced-motion: reduce)");
const needle = svg.querySelector('[data-part="years-needle"]');
const merc = svg.querySelector('[data-part="mercury"]');
const mParts = { fill: merc.querySelector(".iso-fill"), shades: [...merc.querySelectorAll(".iso-shade")], top: merc.querySelector(".iso-top"), edge: merc.querySelector(".iso-edge") };
const yearsIn = document.getElementById("cask-years");
const playBtn = document.getElementById("cask-play");
const SUMMER = { scotland: 15, kentucky: 38, taiwan: 33 };

const st = { cask: "barrel", climate: "scotland", char: 3, prev: "bourbon", years: 12 };
const now = { years: 12, temp: SUMMER.scotland };
let playing = false, frame = 0, last = 0, visible = true, clock = 0;
const pick = () => ({ cask: CASKS.find((c) => c.id === st.cask), climate: CLIMATES.find((c) => c.id === st.climate), char: CHARS.find((c) => c.n === st.char), prev: PREV.find((p) => p.id === st.prev) });
const fmt = (p) => p[0].toFixed(1) + " " + p[1].toFixed(1);

// 원의 아래쪽 활꼴 넓이 비율이 f가 되는 높이(반지름 단위, -1~1)
function levelFor(f) {
  let lo = -1, hi = 1;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    const th = 2 * Math.acos(-m); // 아래쪽 활꼴의 중심각
    const a = (th - Math.sin(th)) / (2 * Math.PI);
    if (a < f) lo = m; else hi = m;
  }
  return (lo + hi) / 2;
}
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };

// 바람에 나가는 '천사의 몫' 점
const wisps = Array.from({ length: 6 }, (_, i) => { const c = document.createElementNS("http://www.w3.org/2000/svg", "circle"); c.setAttribute("class", "wisp"); c.setAttribute("r", "1.2"); svg.appendChild(c); return { c, t: i / 6, s: 0.6 + (i % 3) * 0.2 }; });

function drawHead() {
  const { cask, climate, char, prev } = pick();
  const v = C.variants[cask.id];
  const [x, yh, zc] = v.head;
  const R = v.Rh;
  const charT = 0.5 + char.n * 0.45;
  const ri = R - charT;
  const pt = (u, w) => iso([x + u, yh + 0.05, zc + w], P);
  const circle = (r, n = 64) => Array.from({ length: n }, (_, j) => { const a = (j / n) * Math.PI * 2; return pt(Math.cos(a) * r, Math.sin(a) * r); });
  const s = ageStats(now.years, cask, climate);
  const h = levelFor(s.keep) * ri;
  const below = [], above = [];
  const n = 72;
  for (let j = 0; j <= n; j++) {
    const a = -Math.PI / 2 + (j / n) * Math.PI * 2;
    const u = Math.cos(a) * ri, w = Math.sin(a) * ri;
    (w <= h ? below : above).push([u, w]);
  }
  const half = Math.sqrt(Math.max(0, ri * ri - h * h));
  const liq = [...below.filter(([, w]) => w <= h)].sort((p, q) => Math.atan2(p[1], p[0]) - Math.atan2(q[1], q[0]));
  const seg = (pts, chordFirst) => "M" + pts.map(([u, w]) => fmt(pt(u, w))).join("L") + "Z";
  // 액체: 수면 오른쪽 → 아래 호 → 수면 왼쪽
  const arcBelow = [], arcAbove = [];
  const a0 = Math.asin(Math.max(-1, Math.min(1, h / ri)));
  for (let j = 0; j <= 48; j++) { const a = a0 - (j / 48) * (Math.PI + 2 * a0); arcBelow.push([Math.cos(a) * ri, Math.sin(a) * ri]); }
  for (let j = 0; j <= 48; j++) { const a = a0 + (j / 48) * (Math.PI - 2 * a0); arcAbove.push([Math.cos(a) * ri, Math.sin(a) * ri]); }
  void liq; void half;
  svg.querySelector(`[data-cask="${cask.id}"] [data-part="liquid"]`).setAttribute("d", s.keep > 0.002 ? seg(arcBelow) : "");
  svg.querySelector(`[data-cask="${cask.id}"] [data-part="headspace"]`).setAttribute("d", s.keep < 0.998 ? seg(arcAbove) : "");
  const outer = circle(R), inner = circle(ri);
  const ring = svg.querySelector(`[data-cask="${cask.id}"] [data-part="char"]`);
  ring.setAttribute("d", "M" + outer.map(fmt).join("L") + "Z M" + inner.reverse().map(fmt).join("L") + "Z");
  ring.setAttribute("fill-rule", "evenodd");
  svg.style.setProperty("--dram", mix("#e9e4cf", prev.tint, Math.min(1, s.wood * 1.05)));
  return s;
}

function draw() {
  const { cask, climate } = pick();
  const s = drawHead();
  const a = C.SWEEP_FROM + C.SWEEP * Math.min(1, now.years / C.YEARS_MAX);
  const [x, y] = C.DIAL;
  needle.setAttribute("d", lineOnTop([x - Math.sin(a) * 3, y + Math.cos(a) * 3], [x + Math.sin(a) * (C.DIAL_R - 3.6), y - Math.cos(a) * (C.DIAL_R - 3.6)], C.DIAL_TOP + 0.2, P));
  const T = C.THERMO;
  const p = cylinder(T.cx, T.y, 0.8, T.z0, Math.max(1, T.tz0 + now.temp * T.tzK - T.z0), P, 12);
  mParts.fill.setAttribute("d", p.fill); mParts.shades.forEach((el, i) => el.setAttribute("d", p.shades[i] || "")); mParts.top.setAttribute("d", p.top); mParts.edge.setAttribute("d", p.outline);
  // 증발 점: 기후가 더울수록 많이, 빨리
  const v = C.variants[cask.id];
  const rate = climate.angel / 10;
  wisps.forEach((w, i) => {
    const on = !still.matches && i < 2 + Math.round(rate * 4);
    if (!on) { w.c.style.opacity = 0; return; }
    const t = (w.t + clock * 0.25 * w.s * (0.6 + rate)) % 1;
    const q = iso([v.bung[0] + Math.sin(t * 6 + i) * 2.4, v.bung[1] + Math.cos(t * 5 + i) * 1.5, v.bung[2] + t * 34], P);
    w.c.setAttribute("cx", q[0].toFixed(1)); w.c.setAttribute("cy", q[1].toFixed(1));
    w.c.style.opacity = (Math.sin(Math.PI * t) * 0.7).toFixed(2);
  });
  const text = `${Math.round(now.years)}년 · ${s.litres.toFixed(0)} L 남음 · ${s.abv.toFixed(1)}% · 증발 ${s.lost.toFixed(0)} L`;
  if (readout.textContent !== text) readout.textContent = text;
}

function tick(time) {
  const dt = last ? Math.min((time - last) / 1000, 1 / 20) : 1 / 60;
  last = time; clock += dt;
  if (playing) { st.years += dt * 2.4; if (st.years >= 30) { st.years = 30; setPlay(false); } yearsIn.value = Math.round(st.years); label(); }
  const ease = (a, b, k) => (still.matches ? b : a + (b - a) * (1 - Math.exp(-dt / k)));
  now.years = playing ? st.years : ease(now.years, st.years, 0.3);
  now.temp = ease(now.temp, SUMMER[st.climate], 0.5);
  draw();
  frame = visible && !still.matches ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "80px 0px" }).observe(stage);

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const label = () => { document.getElementById("cask-years-v").textContent = Math.round(st.years) + "년"; };
function renderInfo() {
  const { cask, climate, char, prev } = pick();
  const y = Math.round(st.years);
  const s = ageStats(y, cask, climate);
  const eq = s.scotland;
  info.innerHTML = `
    <div class="info-head"><div>
      <p class="info-region">${esc(cask.ko)} ${cask.litres}L · ${esc(climate.short)} · ${y}년</p>
      <h2>${s.litres.toFixed(0)} L 남음 <span>처음 ${cask.litres} L</span></h2>
      <p class="info-tag">${y}년 동안 ${s.lost.toFixed(0)} L (${Math.round((1 - s.keep) * 100)}%)가 증발했어요.</p>
    </div></div>
    <div class="facts facts-4">
      <div class="fact"><span>연 증발량</span><b>약 ${climate.angel}%</b><small>${esc(climate.temp)} · ${esc(climate.rh)}</small></div>
      <div class="fact"><span>통 속 도수</span><b>${s.abv.toFixed(1)}%</b><small>입통 ${climate.entry}% → 해마다 ${climate.drift > 0 ? "+" : ""}${climate.drift}%p</small></div>
      <div class="fact"><span>나무 영향</span><b>${Math.round(s.wood * 100)}%</b><div class="meter"><i style="width:${Math.round(s.wood * 100)}%"></i></div><small>배럴·스코틀랜드 ${Math.round(eq)}년 상당</small></div>
      <div class="fact"><span>나무 접촉 면적</span><b>배럴의 ${Math.round(contactOf(cask.litres) * 100)}%</b><small>작은 통일수록 넓어요</small></div>
    </div>
    <div class="cols">
      <div><h3>${esc(prev.ko)}</h3><ul class="notes">${prev.notes.map((n) => `<li>${esc(n)}</li>`).join("")}</ul></div>
      <div><h3>차링 ${esc(char.ko)}</h3><p class="small">버번 통 안쪽을 불로 태운 시간이에요. 오래 태울수록 숯층이 두꺼워져 바닐라·캐러멜 맛이 강해지고, 유황 같은 잡내를 더 걸러요.</p></div>
      <div><h3>창고</h3><p class="small">${esc(climate.note)}</p></div>
    </div>
    <p class="rule"><b>규정</b> 스카치는 스코틀랜드 안에서 오크통에 3년 이상 숙성해야 해요(다이얼의 흰 점). 버번은 반드시 새로 태운 오크통을 써야 해서, 한 번 쓴 버번 통이 스코틀랜드와 일본으로 팔려 가요.</p>
    <p class="tip">${esc(cask.note)}</p>`;
}

function update(fromUser) {
  view.querySelectorAll("[data-cask]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.cask === st.cask)));
  view.querySelectorAll("[data-climate]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.climate === st.climate)));
  view.querySelectorAll("[data-char]").forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.char === st.char)));
  view.querySelectorAll("[data-prev]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.prev === st.prev)));
  svg.querySelectorAll("g[data-cask]").forEach((g) => { g.style.display = g.dataset.cask === st.cask ? "" : "none"; });
  label();
  renderInfo();
  if (fromUser) window.WA.setSub("cask", st.cask);
  run();
}
view.querySelectorAll("button[data-cask]").forEach((b) => b.addEventListener("click", () => { st.cask = b.dataset.cask; update(true); }));
view.querySelectorAll("button[data-climate]").forEach((b) => b.addEventListener("click", () => { st.climate = b.dataset.climate; update(); }));
view.querySelectorAll("button[data-char]").forEach((b) => b.addEventListener("click", () => { st.char = +b.dataset.char; update(); }));
view.querySelectorAll("button[data-prev]").forEach((b) => b.addEventListener("click", () => { st.prev = b.dataset.prev; update(); }));
yearsIn.addEventListener("input", () => { setPlay(false); st.years = +yearsIn.value; update(); });
function setPlay(on) {
  playing = on;
  if (on && st.years >= 30) st.years = 0;
  playBtn.textContent = on ? "❚❚ 멈춤" : "▶ 세월 재생";
  playBtn.setAttribute("aria-pressed", String(on));
  if (!on) renderInfo();
  run();
}
playBtn.addEventListener("click", () => setPlay(!playing));
let infoTimer = 0;
setInterval(() => { if (playing && ++infoTimer % 2 === 0) renderInfo(); }, 400);

window.WA.tips(stage, document.getElementById("cask-tip"), {
  display: () => { const { cask } = pick(); return [`${cask.ko} (${cask.litres} L)`, "숙성", "머리를 유리로 바꾼 전시용 통이에요. 액체 높이가 남은 양, 안쪽 검은 띠가 태운 숯층이에요."]; },
  rack: () => ["더니지 랙", "숙성고", "흙바닥 위에 나무 보를 깔고 통을 2~3단으로 눕혀 쌓는 전통 창고예요. 서늘하고 습해서 천천히 익어요."],
  years: () => ["숙성 연수 다이얼", "시간", `지금 ${Math.round(now.years)}년. 흰 점은 스카치 최소 숙성 3년이에요.`],
  thermo: () => { const { climate } = pick(); return ["여름 창고 온도", "기후", `${climate.ko}: ${climate.temp}. 더울수록 나무가 술을 빨리 들이마시고 내뱉어 숙성이 빨라요.`]; },
});

const fromHash = CASKS.find((c) => c.id === window.WA.sub("cask"));
if (fromHash) st.cask = fromHash.id;
update();
now.years = st.years;
draw();
