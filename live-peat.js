// Fig 3 · 피트. iso-kit 함수, model.mjs, PEAT_CFG가 앞에 인라인된다.
const C = PEAT_CFG;
const P = C.P;
const stage = document.getElementById("peat-stage");
const svg = stage.querySelector("svg");
const readout = stage.closest(".iso-plate").querySelector("[data-readout]");
const info = document.getElementById("peat-info");
const view = document.querySelector('.view[data-view="peat"]');
const still = matchMedia("(prefers-reduced-motion: reduce)");
const needle = svg.querySelector('[data-part="ppm-needle"]');
const fire = svg.querySelector('[data-part="fire"]');
const jars = [...svg.querySelectorAll("[data-peat]")];
const chips = [...view.querySelectorAll("[data-peat-chip]")];

let idx = PEATS.findIndex((p) => p.id === "laphroaig");
let shown = PEATS[idx].ppm, frame = 0, last = 0, visible = true, clock = 0;
const angle = (ppm) => C.SWEEP_FROM + C.SWEEP * Math.sqrt(Math.max(0, Math.min(C.PPM_MAX, ppm)) / C.PPM_MAX);

// 연기 점
const K = C.KILN;
const smoke = Array.from({ length: 22 }, (_, i) => {
  const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  c.setAttribute("class", "smoke");
  svg.appendChild(c);
  const r = (n) => (Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1;
  return { c, t: Math.abs(r(1)), u: Math.abs(r(2)), v: Math.abs(r(3)), s: 0.7 + Math.abs(r(4)) * 0.6 };
});

function draw() {
  const ppm = shown;
  const a = angle(ppm) + (still.matches ? 0 : Math.sin(clock * 2.3) * 0.01);
  const [x, y] = C.DIAL;
  needle.setAttribute("d", lineOnTop([x - Math.sin(a) * 3.4, y + Math.cos(a) * 3.4], [x + Math.sin(a) * (C.DIAL_R - 4), y - Math.cos(a) * (C.DIAL_R - 4)], C.DIAL_TOP + 0.2, P));
  const heat = Math.min(1, Math.sqrt(ppm / 60));
  fire.style.opacity = (0.12 + 0.88 * heat * (still.matches ? 1 : 0.85 + 0.15 * Math.sin(clock * 9) * Math.sin(clock * 5.3))).toFixed(2);
  const n = ppm <= 0 ? 0 : Math.round(4 + 18 * Math.sqrt(ppm / C.PPM_MAX));
  smoke.forEach((s, i) => {
    if (i >= n || still.matches) { s.c.style.opacity = 0; return; }
    const t = (s.t + clock * 0.12 * s.s) % 1;
    // 몰트 층 위에서 출발해 가운데로 모이며 환기탑 위로 빠져나간다
    const cx = K.x + K.w / 2, cy = K.y + K.d / 2;
    const spread = (1 - t) * 0.5;
    const px = cx + (s.u - 0.5) * K.w * spread * 1.6 + Math.sin(clock + i) * 1.5;
    const py = cy + (s.v - 0.5) * K.d * spread * 1.6;
    const pz = C.BED_Z + t * (C.VENT_Z + 22 - C.BED_Z);
    const q = iso([px, py, pz], P);
    s.c.setAttribute("cx", q[0].toFixed(1));
    s.c.setAttribute("cy", q[1].toFixed(1));
    s.c.setAttribute("r", (1 + t * 2.6).toFixed(2));
    s.c.style.opacity = (Math.sin(Math.PI * t) * (0.25 + 0.5 * heat)).toFixed(2);
  });
  const p = PEATS[idx];
  const text = `${p.ko} · ${Math.round(ppm)} ppm`;
  if (readout.textContent !== text) readout.textContent = text;
}
function tick(time) {
  const dt = last ? Math.min((time - last) / 1000, 1 / 20) : 1 / 60;
  last = time; clock += dt;
  shown = still.matches ? PEATS[idx].ppm : shown + (PEATS[idx].ppm - shown) * (1 - Math.exp(-dt / 0.45));
  draw();
  frame = visible && !still.matches ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "80px 0px" }).observe(stage);

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const level = (ppm) => (ppm === 0 ? "피트 없음" : ppm < 15 ? "은은함" : ppm < 30 ? "중간" : ppm < 60 ? "강함" : "아주 강함");
function renderInfo() {
  const p = PEATS[idx];
  const sorted = [...PEATS].sort((a, b) => a.ppm - b.ppm);
  info.innerHTML = `
    <div class="info-head"><div>
      <p class="info-region">${esc(p.region)} · 몰트 페놀</p>
      <h2>${esc(p.ko)} <span>${p.ppm} ppm · ${level(p.ppm)}</span></h2>
      <p class="info-tag">${esc(p.note)}</p>
    </div></div>
    <div class="ppm-ladder">${sorted.map((q) => `<button type="button" class="ppm-row${q.id === p.id ? " on" : ""}" data-peat-chip="${q.id}"><span>${esc(q.ko)}</span><i style="width:${Math.max(1.5, Math.sqrt(q.ppm / 309) * 100)}%"></i><b>${q.ppm}</b></button>`).join("")}</div>
    <p class="small muted">막대는 다이얼과 같은 제곱근 눈금이에요.</p>
    <div class="cols">
      <div><h3>병 속에는 얼마나 남나</h3><p class="small">페놀은 무거워서 증류 후반(테일 쪽)에 몰려 나와요. 그래서 컷을 늦게 할수록 많이 남고, 새 원액에는 보통 몰트 수치의 1/3 안팎만 남아요. 숙성하면서 더 줄어서, 오래 숙성한 피트 위스키는 연기가 부드러워져요.</p></div>
      <div><h3>어떤 연기인가</h3><p class="small">ppm은 양만 알려 줘요. 아일라의 바닷가 이탄은 요오드·해초 냄새, 오크니처럼 히스가 많은 땅의 이탄은 꽃·꿀 같은 연기를 내요. 페놀 종류(구아이아콜, 크레졸 등)의 비율이 달라서예요.</p></div>
    </div>
    <p class="rule"><b>숫자 읽기</b> 0 = 피트 없음, 15 이하 = 은은함, 20~30 = 중간, 40 이상 = 강함. 같은 ppm이라도 증류 방식과 숙성에 따라 느낌이 꽤 달라요.</p>`;
  info.querySelectorAll("[data-peat-chip]").forEach((b) => b.addEventListener("click", () => select(PEATS.findIndex((q) => q.id === b.dataset.peatChip), true)));
}
function select(i, fromUser) {
  idx = i;
  const p = PEATS[idx];
  chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.peatChip === p.id)));
  jars.forEach((j) => j.toggleAttribute("data-on", j.dataset.peat === p.id));
  renderInfo();
  if (fromUser) window.WA.setSub("peat", p.id);
  run();
}
chips.forEach((c) => c.addEventListener("click", () => select(PEATS.findIndex((q) => q.id === c.dataset.peatChip), true)));
jars.forEach((j) => j.addEventListener("click", () => select(+j.dataset.i, true)));

window.WA.tips(stage, document.getElementById("peat-tip"), {
  furnace: () => ["아궁이", "건조", `이탄을 태워 뜨거운 연기를 위로 올려요. 피트를 쓰지 않는 증류소는 뜨거운 공기만 써요. 지금 ${PEATS[idx].ko}: ${PEATS[idx].ppm} ppm.`],
  bed: () => ["타공 바닥과 몰트 층", "건조", "구멍 뚫린 바닥 위에 싹 틔운 보리를 깔아요. 아래에서 올라온 연기가 이 층을 지나가며 페놀이 붙어요."],
  kiln: () => ["킬른 (건조 가마)", "건조", "위쪽 탑 지붕은 연기와 습기를 빼는 환기탑이에요. 증류소 지붕의 탑 모양이 여기서 왔어요."],
  peat: () => ["이탄 (피트)", "연료", "식물이 수천 년 동안 물속에 쌓여 반쯤 썩은 흙덩이예요. 잘라 말린 뒤 연료로 써요."],
  floor: () => ["발아 바닥", "몰팅", "물에 불린 보리를 바닥에 펼쳐 4~6일 싹을 틔워요. 싹이 트며 생긴 효소가 나중에 전분을 당으로 바꿔요."],
  shiel: () => ["실 (나무 삽)", "몰팅", "싹이 엉키지 않고 온도가 고르게 유지되도록 하루 몇 번씩 보리를 뒤집는 삽이에요."],
  stand: () => ["샘플 진열대", "비교", "뒤로 갈수록 피트가 강한 몰트예요. 병을 누르면 그 증류소로 바뀌어요."],
  jar: (g) => { const p = PEATS[+g.dataset.i]; return [`${p.ko} 몰트`, `${p.region} · ${p.ppm} ppm`, p.note]; },
  dial: () => ["페놀 ppm 다이얼", "측정", "0~60 사이가 넓게 보이도록 제곱근 눈금을 썼어요. 300 근처는 옥토모어 같은 예외예요."],
});

const fromHash = PEATS.findIndex((p) => p.id === window.WA.sub("peat"));
select(fromHash >= 0 ? fromHash : idx);
shown = PEATS[idx].ppm;
draw();
