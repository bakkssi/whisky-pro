// 4. 라벨 · 테이스팅 화면 마크업
const LABEL = [
  ["SINGLE MALT", "싱글 몰트", "한 증류소에서 맥아 보리 100%로, 단식 증류기를 써서 만든 위스키. 여러 증류소 원액을 섞으면 '블렌디드 몰트'예요."],
  ["AGED 12 YEARS", "숙성 연수", "병 속 원액 가운데 가장 어린 것의 나이예요. 20년 원액이 섞여 있어도 12년 원액이 한 방울이라도 들어가면 12년."],
  ["CASK STRENGTH 58.4%", "캐스크 스트렝스", "통에서 꺼낸 도수 그대로, 물을 타지 않고 병입했다는 뜻. 보통 50~65%예요."],
  ["NON CHILL-FILTERED", "비냉각 여과 (NCF)", "병입 전 0℃ 안팎으로 식혀 지방산 에스테르를 걸러 내는 과정을 생략했다는 뜻. 46% 아래로 내려가거나 차가워지면 살짝 뿌옇게 흐려질 수 있어요."],
  ["NATURAL COLOUR", "색소 무첨가", "스카치는 색을 맞추려고 캐러멜 색소(E150a)를 넣는 것이 허용돼요. 이 표시는 넣지 않았다는 뜻이에요."],
  ["SINGLE CASK No.1043", "싱글 캐스크", "통 하나에서만 나온 원액. 같은 제품이라도 통 번호가 다르면 맛이 달라요."],
  ["BOTTLE 112 OF 248", "병 번호", "그 통에서 나온 병의 총 개수와 순번이에요."],
  ["DISTILLED 2011 · BOTTLED 2023", "증류·병입 연도", "위스키는 병 속에서는 숙성되지 않아요. 나이는 증류부터 병입까지만 셉니다."],
];
const RULES = [
  ["스카치", "스코틀랜드에서 증류하고 오크통에서 3년 이상 숙성. 증류 도수 94.8% 이하, 병입 40% 이상. 캐러멜 색소 외 첨가물 금지."],
  ["버번", "미국산, 옥수수 51% 이상, 새로 태운 오크통 숙성. 증류 80% 이하, 입통 62.5% 이하, 병입 40% 이상. 첨가물 금지."],
  ["스트레이트 버번", "위 조건 + 2년 이상 숙성. 4년 미만이면 숙성 연수를 반드시 표기."],
  ["보틀드 인 본드", "한 증류소에서 한 증류 시즌에 만든 원액, 정부 감독 창고에서 4년 이상, 정확히 50%(100 proof)로 병입."],
  ["아이리시", "아일랜드섬에서 증류하고 나무통에서 3년 이상 숙성."],
  ["재패니즈 (업계 기준)", "일본 안에서 당화·발효·증류하고, 일본에서 3년 이상 숙성·병입. 맥아를 반드시 사용. 2024년부터 적용된 일본양주주조조합 자율 기준이에요."],
];
export function viewTaste({ k, M, esc, stage }) {
  return `
<section class="view" data-view="taste" role="tabpanel" hidden>
  <div class="view-split">
  <aside class="side">
    <p class="side-note">물을 조금 타면 알코올이 코를 덜 찌르고 숨어 있던 향이 올라와요. 잔에 30ml를 따랐다고 보고 물을 더해 보세요.</p>
    <p class="side-title">위스키</p>
    <div class="chips chips-row chips-col" role="group" aria-label="위스키 도수">${M.DRAMS.map((d, i) => `<button type="button" class="chip" data-dram="${d.id}" aria-pressed="${i === 0}">${esc(d.ko)} <b>${d.abv}%</b></button>`).join("")}</div>
    <div class="controls">
      <label class="range"><span>물 <b id="water-v"></b></span><input type="range" id="water" min="0" max="30" step="1" value="0"></label>
      <div class="btn-row"><button type="button" class="play" data-add="1">+ 1ml</button><button type="button" class="play" data-add="-30">비우기</button></div>
      <label class="check"><input type="checkbox" id="chill"> 잔이 차가울 때 (얼음·냉장)</label>
    </div>
  </aside>
  <div class="center">
  ${k.plateHtml({
    fig: "Fig 4",
    title: "Nosing mat",
    hint: "부품에 마우스를 올려 보세요",
    readout: "",
    keys: [
      { mark: "lit", label: "다이얼: 잔 속 도수, 흰 점 = 46%와 20%" },
      { mark: "raised", label: "잔의 수위와 색: 물을 탈수록 높아지고 옅어져요" },
    ],
    caption: "물과 위스키를 섞을 때 부피가 조금 줄어드는 효과는 무시하고 계산했어요. 1ml는 피펫으로 약 20방울입니다.",
    body: stage("taste-stage", "taste", "테이스팅 매트 그림") + `<div class="bubble" id="taste-tip" role="tooltip" hidden></div>`,
  })}
  </div>
  <section class="card" id="taste-info" aria-live="polite"></section>
  </div>
  <section class="label-sec">
    <h2>라벨 읽기</h2>
    <div class="label-grid">
      <div class="label-card" aria-hidden="true">
        <p class="lb-top">SAMPLE DISTILLERY · SPEYSIDE</p>
        ${LABEL.map(([t], i) => `<p class="lb-line" data-lb="${i}"><i>${i + 1}</i>${esc(t)}</p>`).join("")}
        <p class="lb-foot">700 ml · PRODUCT OF SCOTLAND</p>
      </div>
      <ol class="label-list">${LABEL.map(([, ko, d], i) => `<li data-lb="${i}"><b>${esc(ko)}</b> ${esc(d)}</li>`).join("")}</ol>
    </div>
    <h2>이름에 붙는 법적 조건</h2>
    <dl class="glossary">${RULES.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join("")}</dl>
  </section>
</section>`;
}
