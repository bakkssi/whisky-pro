// 2. 숙성 · 캐스크 화면 마크업
export function viewCask({ k, M, esc, stage }) {
  const seg = (name, label, list, key, text) => `<div class="seg" role="group" aria-label="${label}"><span>${label}</span>${list.map((x, i) => `<button type="button" class="chip" data-${name}="${x[key]}" aria-pressed="${i === (name === "cask" ? 1 : 0)}">${esc(text(x))}</button>`).join("")}</div>`;
  return `
<section class="view view-split" data-view="cask" role="tabpanel" hidden>
  <aside class="side">
    <p class="side-note">통 크기, 창고 기후, 안쪽을 태운 정도, 전에 담았던 술이 숙성 속도와 맛을 바꿔요. 통 머리의 유리창으로 남은 양을 볼 수 있어요.</p>
    ${seg("cask", "통 크기", M.CASKS, "id", (c) => `${c.ko} ${c.litres}L`)}
    ${seg("climate", "창고", M.CLIMATES, "id", (c) => c.short)}
    ${seg("char", "차링", M.CHARS, "n", (c) => `#${c.n}`)}
    ${seg("prev", "전에 담은 술", M.PREV, "id", (c) => c.ko.split(" (")[0])}
    <div class="controls">
      <button type="button" class="play" id="cask-play" aria-pressed="false">▶ 세월 재생</button>
      <label class="range"><span>숙성 <b id="cask-years-v"></b></span><input type="range" id="cask-years" min="0" max="30" step="1" value="12"></label>
    </div>
  </aside>
  <div class="center">
  ${k.plateHtml({
    fig: "Fig 2",
    title: "Dunnage warehouse",
    hint: "부품에 마우스를 올려 보세요",
    readout: "",
    keys: [
      { mark: "lit", label: "통 머리 유리창: 남은 술의 높이, 안쪽 검은 띠 = 탄화층" },
      { mark: "raised", label: "다이얼 = 숙성 연수, 온도계 = 여름 창고 온도" },
    ],
    caption: "증발량과 도수 변화는 기후별로 흔히 인용되는 연평균 대략값으로 계산했어요. 같은 창고 안에서도 층과 위치에 따라 차이가 큽니다.",
    body: stage("cask-stage", "cask", "숙성고 그림") + `<div class="bubble" id="cask-tip" role="tooltip" hidden></div>`,
  })}
  </div>
  <section class="card" id="cask-info" aria-live="polite"></section>
</section>`;
}
