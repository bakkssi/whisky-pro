// node build.mjs  →  index.html + figs/*.js  (GitHub Pages에 그대로 올린다)
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "./kit/iso-kit.mjs";
import * as M from "./model.mjs";
import { buildCut } from "./fig-cut.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(join(HERE, f), "utf8");
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const strip = (src) => src.replace(/^export /gm, "").replace(/^import .*$/gm, "");

const FIGS = {};
const CFG = {};
const cut = buildCut();
FIGS.cut = cut.svg;
CFG.CUT_CFG = cut.config;
const optional = async (file, fn, name, cfgName) => {
  if (!existsSync(join(HERE, file))) return null;
  const mod = await import("./" + file);
  const fig = mod[fn]();
  FIGS[name] = fig.svg;
  CFG[cfgName] = fig.config;
  return fig;
};
const cask = await optional("fig-cask.mjs", "buildCask", "cask", "CASK_CFG");
const peat = await optional("fig-peat.mjs", "buildPeat", "peat", "PEAT_CFG");
const taste = await optional("fig-taste.mjs", "buildTaste", "taste", "TASTE_CFG");

mkdirSync(join(HERE, "figs"), { recursive: true });
const FIG_VERSION = {};
for (const [name, markup] of Object.entries(FIGS)) {
  const js = `(window.WA_FIG = window.WA_FIG || {})[${JSON.stringify(name)}] = ${JSON.stringify(markup)};\n`;
  writeFileSync(join(HERE, "figs", name + ".js"), js);
  FIG_VERSION[name] = createHash("sha1").update(js).digest("hex").slice(0, 8);
}

const liveFile = (name, view) => (existsSync(join(HERE, name)) ? (view ? `window.WA.init[${JSON.stringify(view)}] = () => {\n${read(name)}\n};` : `{\n${read(name)}\n}`) : "");
const stage = (id, fig, label, w = 960, h = 560) => `<div class="iso-stage" id="${id}" tabindex="0" aria-label="${esc(label)}" data-fig="${fig}" style="aspect-ratio:${w}/${h}"></div>`;

const VIEWS = [
  { id: "cut", ko: "증류 컷", sub: "헤드 · 하트 · 테일" },
  { id: "cask", ko: "숙성 · 캐스크", sub: "통 · 차링 · 천사의 몫" },
  { id: "peat", ko: "피트 · 몰팅", sub: "페놀 PPM 10곳" },
  { id: "taste", ko: "라벨 · 테이스팅", sub: "규정 읽기 · 물 타기" },
];
const viewNav = VIEWS.map((v, i) => `<button type="button" class="view-tab" role="tab" data-view-tab="${v.id}" aria-selected="${i === 0}"><span class="vt-no">${String(i + 1).padStart(2, "0")}</span><span class="vt-ko">${v.ko}</span><span class="vt-sub">${v.sub}</span></button>`).join("");

// ── 1. 증류 컷 ──
const cutView = `
<section class="view view-split" data-view="cut" role="tabpanel">
  <aside class="side">
    <p class="side-note">2차 증류에서 나오는 술은 처음에 80%가 넘고 점점 묽어져요. 가운데 '하트'만 통에 넣고, 앞(헤드)과 뒤(테일)는 다음 증류에 다시 넣어요.</p>
    <p class="side-title">컷 예시</p>
    <div class="chips chips-row chips-col" role="group" aria-label="컷 예시">${M.CUTS.map((c) => `<button type="button" class="chip" data-cut="${c.id}" aria-pressed="false">${esc(c.ko)} <b>${c.start}→${c.end}</b></button>`).join("")}</div>
    <div class="controls">
      <button type="button" class="play" id="cut-play" aria-pressed="true">❚❚ 멈춤</button>
      <label class="range"><span>하트 시작 <b id="cut-start-v"></b></span><input type="range" id="cut-start" min="70" max="80" step="1" value="75"></label>
      <label class="range"><span>하트 끝 <b id="cut-end-v"></b></span><input type="range" id="cut-end" min="52" max="70" step="1" value="64"></label>
      <div class="phase" id="cut-phase" aria-live="polite"></div>
    </div>
  </aside>
  <div class="center">
  ${k.plateHtml({
    fig: "Fig 1",
    title: "Spirit safe",
    hint: "기록판을 끌거나 ← → · 스페이스",
    readout: "",
    keys: [
      { mark: "lit", label: "세이프 안 주둥이: 하트일 때만 오른쪽(스피릿) 깔때기로" },
      { mark: "raised", label: "기록판: 시간에 따른 도수 곡선과 두 컷 선" },
      { mark: "flat", label: "리시버 옆 유리관 = 모인 양" },
    ],
    caption: "도수 곡선은 스피릿 스틸 한 번(몇 시간)의 전형적인 모양을 단순화한 것입니다. 실제 컷 포인트는 증류소마다, 스틸 모양과 가열 속도마다 다릅니다.",
    body: stage("cut-stage", "cut", "스피릿 세이프 그림") + `<div class="bubble" id="cut-tip" role="tooltip" hidden></div>`,
  })}
  </div>
  <section class="card" id="cut-info" aria-live="polite"></section>
</section>`;

const placeholder = (id, title) => `<section class="view" data-view="${id}" role="tabpanel" hidden><p class="view-lede">${title} — 준비 중</p></section>`;
const caskView = existsSync(join(HERE, "view-cask.mjs")) ? (await import("./view-cask.mjs")).viewCask({ k, M, esc, stage, fig: cask }) : placeholder("cask", "숙성");
const peatView = existsSync(join(HERE, "view-peat.mjs")) ? (await import("./view-peat.mjs")).viewPeat({ k, M, esc, stage, fig: peat }) : placeholder("peat", "피트");
const tasteView = existsSync(join(HERE, "view-taste.mjs")) ? (await import("./view-taste.mjs")).viewTaste({ k, M, esc, stage, fig: taste }) : placeholder("taste", "테이스팅");

const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>인포그래픽으로 말아주는 위스키 · 애주가 편</title>
<meta name="description" content="증류 컷 포인트, 캐스크와 천사의 몫, 피트 PPM, 라벨 규정과 물 타기까지. 위스키를 더 깊이 파고드는 사람을 위한 아이소메트릭 해부도.">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">
<style>${k.ISO_CSS}${read("base.css")}${read("pro.css")}</style>
<script>try{var t=localStorage.getItem("wa-theme");document.documentElement.dataset.pref=t||"";}catch(e){}</script>
</head>
<body class="iso" data-theme="dark">
<div class="splash" aria-hidden="true"><style>.splash{position:fixed;inset:0;z-index:9999;display:grid;place-content:center;justify-items:center;gap:14px;background:#0d0d0d;color:#d8d2c6;font:600 14px/1.4 "Pretendard",system-ui,sans-serif;letter-spacing:.02em;animation:sp-out .3s ease 1.4s forwards}@media (prefers-color-scheme:light){.splash{background:#f4f2ee;color:#3d3a35}}.sp-g{position:relative;width:34px;height:42px;border:2px solid currentColor;border-top:0;border-radius:0 0 9px 9px;overflow:hidden}.sp-g i{position:absolute;inset:auto 0 0;height:0;background:#d9a03f;animation:sp-fill 1.05s cubic-bezier(.3,.7,.4,1) .1s forwards}.splash p{margin:0}@keyframes sp-fill{to{height:68%}}@keyframes sp-out{to{opacity:0;visibility:hidden}}@media (prefers-reduced-motion:reduce){.sp-g i{animation:none;height:68%}}</style><div class="sp-g"><i></i></div><p>한 잔 말아 오는 중</p></div>
<header class="top">
  <div class="wrap">
    <a class="home-link" href="https://bakkssi.github.io/sul-home/">← 전체 목록</a>
    <p class="eyebrow">WHISKY · CONNOISSEUR EDITION</p>
    <h1>인포그래픽으로 말아주는 <em>위스키</em> · 애주가 편</h1>
    <p class="lede">증류 컷, 숙성 통과 기후, 피트 수치, 라벨 규정과 물 타기를 수치와 함께 정리했어요. <a class="lede-link" href="https://bakkssi.github.io/whisky/">입문 편 보기 →</a></p>
    <button class="theme" type="button" aria-label="밝은/어두운 테마 바꾸기"><span class="theme-sun">☀</span><span class="theme-moon">☾</span></button>
  </div>
</header>
<nav class="view-nav" role="tablist" aria-label="화면 고르기"><div class="wrap view-tabs">${viewNav}</div></nav>
<main class="wrap">
${cutView}
${caskView}
${peatView}
${tasteView}
  <footer class="foot">
    <p>수치는 업계에서 흔히 인용되는 대략값이며 증류소와 배치마다 다릅니다. 음주는 만 19세 이상, 적당히.</p>
  </footer>
</main>
<script type="module">
${strip(read("kit/iso-kit.mjs")).replace(/<\/(script)/gi, "<\\/$1")}
${strip(read("model.mjs"))}
${Object.entries(CFG).map(([n, v]) => `const ${n} = ${JSON.stringify(v)};`).join("\n")}
const FIG_VERSION = ${JSON.stringify(FIG_VERSION)};
${liveFile("live-nav.js")}
${liveFile("live-cut.js", "cut")}
${liveFile("live-cask.js", "cask")}
${liveFile("live-peat.js", "peat")}
${liveFile("live-taste.js", "taste")}
window.WA.boot();
</script>
</body>
</html>
`;
writeFileSync(join(HERE, "index.html"), html);
console.log("wrote index.html", (html.length / 1024).toFixed(0) + " KB", Object.keys(FIGS).map((n) => `${n} ${(FIGS[n].length / 1024).toFixed(0)}KB`).join(" · "));
