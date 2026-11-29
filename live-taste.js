// Fig 4 · 테이스팅. iso-kit 함수, model.mjs, TASTE_CFG가 앞에 인라인된다.
const C = TASTE_CFG;
const P = C.P;
const stage = document.getElementById("taste-stage");
const svg = stage.querySelector("svg");
const readout = stage.closest(".iso-plate").querySelector("[data-readout]");
const info = document.getElementById("taste-info");
const view = document.querySelector('.view[data-view="taste"]');
const still = matchMedia("(prefers-reduced-motion: reduce)");
const needle = svg.querySelector('[data-part="abv-needle"]');
const liquid = svg.querySelector('[data-part="liquid"]');
const levels = [...liquid.querySelectorAll("[data-level]")];
const drop = svg.querySelector('[data-part="drop"]');
const waterIn = document.getElementById("water");
const chill = document.getElementById("chill");

let dram = DRAMS[0], water = 0, shownAbv = DRAMS[0].abv, frame = 0, last = 0, visible = true, dropT = -1, shownLevel = 0;
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
const abvNow = () => dilute(dram.abv, C.DRAM_ML, water);

function draw() {
  const a = C.SWEEP_FROM + (C.SWEEP * shownAbv) / C.ABV_MAX;
  const [x, y] = C.DIAL;
  needle.setAttribute("d", lineOnTop([x - Math.sin(a) * 3.2, y + Math.cos(a) * 3.2], [x + Math.sin(a) * (C.DIAL_R - 3.8), y - Math.cos(a) * (C.DIAL_R - 3.8)], C.DIAL_TOP + 0.2, P));
  const lv = Math.round(shownLevel);
  levels.forEach((g, i) => { g.style.display = i === lv ? "" : "none"; });
  // 물방울: 피펫 끝에서 수면까지
  if (dropT >= 0) {
    const z0 = C.PIP_TIP - 0.5, z1 = C.levelZ[lv];
    const z = z0 - (z0 - z1) * dropT * dropT;
    const q = iso([C.PIP[0], C.PIP[1], z], P);
    drop.setAttribute("cx", q[0].toFixed(1)); drop.setAttribute("cy", q[1].toFixed(1));
    drop.style.opacity = dropT < 0.95 ? 0.9 : 0;
  } else drop.style.opacity = 0;
  const abv = abvNow();
  const text = `${dram.abv}% 30ml + 물 ${water}ml → ${abv.toFixed(1)}%`;
  if (readout.textContent !== text) readout.textContent = text;
}
function tick(time) {
  const dt = last ? Math.min((time - last) / 1000, 1 / 20) : 1 / 60;
  last = time;
  const calm = still.matches;
  const ease = (a, b, s) => (calm ? b : a + (b - a) * (1 - Math.exp(-dt / s)));
  shownAbv = ease(shownAbv, abvNow(), 0.35);
  shownLevel = ease(shownLevel, water, 0.25);
  if (dropT >= 0) { dropT += dt / 0.45; if (dropT >= 1) dropT = -1; }
  draw();
  const busy = Math.abs(shownAbv - abvNow()) > 0.01 || Math.abs(shownLevel - water) > 0.02 || dropT >= 0;
  frame = visible && busy ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
new IntersectionObserver((e) => { visible = e[e.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "80px 0px" }).observe(stage);

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
function paint() {
  const abv = abvNow();
  const t = water / (C.DRAM_ML + water);
  svg.style.setProperty("--dram", mix("#c98a2e", "#e8dcc0", Math.min(1, t * 1.15)));
  const haze = dram.ncf && abv < HAZE_BELOW ? (chill.checked ? 1 : 0.45) : 0;
  liquid.style.setProperty("--haze", haze);
  liquid.toggleAttribute("data-haze", haze > 0);
}
function renderInfo() {
  const abv = abvNow();
  const to20 = waterFor(dram.abv, C.DRAM_ML, NOSE_AT);
  const to40 = waterFor(dram.abv, C.DRAM_ML, 40);
  const hazy = dram.ncf && abv < HAZE_BELOW;
  info.innerHTML = `
    <div class="info-head"><div>
      <p class="info-region">${esc(dram.ko)} · 30ml + 물 ${water}ml (약 ${water * 20}방울)</p>
      <h2>${abv.toFixed(1)}% <span>잔 속 도수</span></h2>
      <p class="info-tag">${esc(dram.note)}</p>
    </div></div>
    <div class="facts facts-4">
      <div class="fact"><span>40%까지</span><b>${to40 > 0 ? `물 ${to40.toFixed(1)}ml` : "이미 40% 이하"}</b><small>병입 최저 도수와 같게</small></div>
      <div class="fact"><span>20%까지</span><b>물 ${to20.toFixed(1)}ml</b><small>블렌더가 노징하는 도수</small></div>
      <div class="fact"><span>잔의 양</span><b>${C.DRAM_ML + water}ml</b><small>위스키 ${C.DRAM_ML} + 물 ${water}</small></div>
      <div class="fact"><span>흐려짐</span><b>${hazy ? (chill.checked ? "뿌옇게 흐려짐" : "약간 흐려질 수 있음") : "맑음"}</b><small>${dram.ncf ? "비냉각 여과" : "냉각 여과됨"}</small></div>
    </div>
    <div class="cols">
      <div><h3>마시는 순서</h3><ol class="steps"><li>잔을 흔들지 말고 코에서 조금 떨어뜨려 향을 맡아요. 입을 살짝 벌리면 알코올이 덜 찔러요.</li><li>조금 머금고 혀 전체에 굴려요.</li><li>삼킨 뒤 남는 맛(피니시)이 얼마나 가는지 봐요.</li><li>물을 몇 방울 넣고 1~3을 다시 해요.</li></ol></div>
      <div><h3>왜 물을 타나</h3><p class="small">도수가 낮아지면 에탄올 분자가 일부 향 성분을 덜 붙잡아서 향이 잔 위로 더 잘 올라와요. 캐스크 스트렝스는 몇 ml, 40%대는 몇 방울이면 충분해요.</p></div>
      <div><h3>흐려지는 이유</h3><p class="small">냉각 여과를 하지 않은 위스키에는 지방산 에스테르가 남아 있어요. 도수가 46% 아래로 내려가거나 차가워지면 이 성분이 엉겨 뿌옇게 보여요. 맛에는 문제가 없어요.</p></div>
    </div>`;
}
function update() {
  view.querySelectorAll("button[data-dram]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.dram === dram.id)));
  waterIn.value = water;
  document.getElementById("water-v").textContent = `${water}ml · ${abvNow().toFixed(1)}%`;
  paint();
  renderInfo();
  run();
}
view.querySelectorAll("button[data-dram]").forEach((b) => b.addEventListener("click", () => { dram = DRAMS.find((d) => d.id === b.dataset.dram); water = 0; update(); window.WA.setSub("taste", dram.id); }));
waterIn.addEventListener("input", () => { const w = +waterIn.value; if (w > water) dropT = 0; water = w; update(); });
view.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => { const add = +b.dataset.add; const w = Math.max(0, Math.min(C.WATER_MAX, water + add)); if (w > water) dropT = 0; water = w; update(); }));
chill.addEventListener("change", update);
// 라벨 번호 ↔ 설명 연결
view.querySelectorAll("[data-lb]").forEach((el) => {
  const on = (v) => view.querySelectorAll(`[data-lb="${el.dataset.lb}"]`).forEach((x) => x.classList.toggle("lb-on", v));
  el.addEventListener("pointerenter", () => on(true));
  el.addEventListener("pointerleave", () => on(false));
});

window.WA.tips(stage, document.getElementById("taste-tip"), {
  glass: () => ["글렌캐런 잔", "노징", "아래가 넓고 위가 좁아 향이 입구로 모여요. 스코틀랜드 증류소들이 시음용으로 많이 써요."],
  pipette: () => ["피펫", "물 타기", "물을 한 방울씩 넣을 때 써요. 1ml가 약 20방울이에요."],
  jug: () => ["물 주전자", "물 타기", "향을 해치지 않도록 염소 냄새 없는 상온의 생수를 써요."],
  bottle: () => ["캐스크 스트렝스 병", "원액", `물을 타지 않고 통 도수 그대로 병입했어요. 지금 고른 위스키: ${dram.ko} ${dram.abv}%.`],
  dial: () => ["도수 다이얼", "계산", `잔 속 도수 ${abvNow().toFixed(1)}%. 흰 점 두 개는 46%(흐려지기 시작하는 선)와 20%(블렌더 노징 도수)예요.`],
  notes: () => ["시음 노트", "기록", "향(노즈), 맛(팔레트), 남는 맛(피니시)을 나눠 적으면 비교하기 쉬워요."],
});

const fromHash = DRAMS.find((d) => d.id === window.WA.sub("taste"));
if (fromHash) dram = fromHash;
shownAbv = abvNow();
update();
draw();
