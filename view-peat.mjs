// 3. 피트 · 몰팅 화면 마크업
export function viewPeat({ k, M, esc, stage }) {
  return `
<section class="view view-split" data-view="peat" role="tabpanel" hidden>
  <aside class="side">
    <p class="side-note">싹 틔운 보리를 말릴 때 아궁이에 이탄(피트)을 태우면 연기 속 페놀이 보리에 붙어요. 그 양을 몰트 1kg당 mg, 즉 ppm으로 적어요.</p>
    <p class="side-title">증류소 (몰트 기준 ppm)</p>
    <div class="chips chips-row chips-col" role="group" aria-label="증류소">${M.PEATS.map((p, i) => `<button type="button" class="chip" data-peat-chip="${p.id}" aria-pressed="${i === 6}">${esc(p.ko)} <b>${p.ppm}</b></button>`).join("")}</div>
  </aside>
  <div class="center">
  ${k.plateHtml({
    fig: "Fig 3",
    title: "Malting & kiln",
    hint: "부품에 마우스를 올려 보세요",
    readout: "",
    keys: [
      { mark: "lit", label: "다이얼: 몰트의 페놀 ppm (제곱근 눈금)" },
      { mark: "raised", label: "가마의 불과 연기: ppm이 높을수록 오래, 진하게" },
      { mark: "flat", label: "진열대: 뒤로 갈수록 피트가 강해요" },
    ],
    caption: "ppm은 증류 전 몰트에서 잰 값이에요. 증류와 숙성을 거치면 병 속에는 이보다 훨씬 적게 남습니다. 수치는 흔히 알려진 대표값이며 배치마다 다릅니다.",
    body: stage("peat-stage", "peat", "몰팅과 피트 가마 그림") + `<div class="bubble" id="peat-tip" role="tooltip" hidden></div>`,
  })}
  </div>
  <section class="card" id="peat-info" aria-live="polite"></section>
</section>`;
}
