// 화면(탭) 전환과 테마. 다른 화면의 코드가 window.WA로 서로 부른다.
window.WA = window.WA || {};
window.WA.init = {};
// ── 그림 불러오기: 보는 탭의 그림만 먼저, 나머지는 브라우저가 한가할 때 ──
const loading = {};
function loadFig(name) {
  if (loading[name]) return loading[name];
  const stage = document.querySelector(`[data-fig="${name}"]`);
  if (!stage) return Promise.resolve();
  stage.setAttribute("data-loading", "");
  loading[name] = new Promise((resolve) => {
    const done = () => {
      stage.innerHTML = window.WA_FIG[name];
      stage.removeAttribute("data-loading");
      stage.style.aspectRatio = "";
      if (window.WA.init[name]) window.WA.init[name]();
      requestAnimationFrame(() => { if (window.WA.fitVisible) window.WA.fitVisible(); });
      resolve();
    };
    if (window.WA_FIG && window.WA_FIG[name]) return done();
    const tag = document.createElement("script");
    tag.src = `figs/${name}.js?v=${FIG_VERSION[name]}`;
    tag.onload = done;
    tag.onerror = () => { stage.removeAttribute("data-loading"); stage.setAttribute("data-failed", ""); resolve(); };
    document.head.appendChild(tag);
  });
  return loading[name];
}
window.WA.loadFig = loadFig;
window.WA.sub = (name) => { const [n, sub] = location.hash.replace(/^#/, "").split("/"); return n === name ? sub || "" : ""; };
const views = [...document.querySelectorAll(".view")];
const viewTabs = [...document.querySelectorAll("[data-view-tab]")];
const names = viewTabs.map((t) => t.dataset.viewTab);

function show(name, { push = true, sub = "" } = {}) {
  if (!names.includes(name)) name = names[0];
  views.forEach((v) => { v.hidden = v.dataset.view !== name; });
  viewTabs.forEach((t) => {
    const on = t.dataset.viewTab === name;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
  });
  const hash = "#" + name + (sub ? "/" + sub : "");
  if (push && location.hash !== hash) history.pushState(null, "", hash);
  window.scrollTo({ top: document.querySelector(".view-nav").offsetTop, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  loadFig(name);
  window.dispatchEvent(new CustomEvent("wa:view", { detail: name }));
}
window.WA.show = show;
window.WA.setSub = (name, sub) => { try { history.replaceState(null, "", "#" + name + "/" + sub); } catch (e) {} };

viewTabs.forEach((t, i) => {
  t.addEventListener("click", () => show(t.dataset.viewTab));
  t.addEventListener("keydown", (e) => {
    let to = null;
    if (e.key === "ArrowRight") to = (i + 1) % viewTabs.length;
    if (e.key === "ArrowLeft") to = (i - 1 + viewTabs.length) % viewTabs.length;
    if (to === null) return;
    e.preventDefault();
    viewTabs[to].focus();
    show(viewTabs[to].dataset.viewTab);
  });
});

const fromHash = () => {
  const [name, sub] = location.hash.replace(/^#/, "").split("/");
  return { name: names.includes(name) ? name : names[0], sub: sub || "" };
};
window.addEventListener("popstate", () => {
  const h = fromHash();
  show(h.name, { push: false });
  if (h.sub) window.dispatchEvent(new CustomEvent("wa:sub", { detail: h }));
});
window.WA.initial = fromHash();
views.forEach((v) => { v.hidden = v.dataset.view !== window.WA.initial.name; });
viewTabs.forEach((t) => {
  const on = t.dataset.viewTab === window.WA.initial.name;
  t.setAttribute("aria-selected", String(on));
  t.tabIndex = on ? 0 : -1;
});

// 테마
const root = document.body;
const pref = document.documentElement.dataset.pref;
const systemLight = matchMedia("(prefers-color-scheme: light)");
root.setAttribute("data-theme", pref || (systemLight.matches ? "light" : "dark"));
document.querySelector(".theme").addEventListener("click", () => {
  const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
  root.setAttribute("data-theme", next);
  try { localStorage.setItem("wa-theme", next); } catch (e) {}
});

// ── 휴대폰: 그림 여백을 잘라내고, 크게 그려 옆으로 밀어 볼 수 있게 ──
const narrow = matchMedia("(max-width: 760px)");
const original = new Map();
function fitStage(stage) {
  const svg = stage.querySelector("svg");
  if (!original.has(svg)) original.set(svg, svg.getAttribute("viewBox"));
  if (!narrow.matches) { svg.setAttribute("viewBox", original.get(svg)); stage.removeAttribute("data-pan"); return; }
  if (stage.offsetParent === null) return; // 숨은 탭은 크기를 잴 수 없음
  svg.setAttribute("viewBox", original.get(svg));
  const b = svg.getBBox();
  const pad = 10;
  svg.setAttribute("viewBox", `${(b.x - pad).toFixed(1)} ${(b.y - pad).toFixed(1)} ${(b.width + pad * 2).toFixed(1)} ${(b.height + pad * 2).toFixed(1)}`);
  stage.setAttribute("data-pan", "");
  if (!stage.dataset.panned) { stage.dataset.auto = "1"; stage.scrollLeft = stage.id === "bench-stage" ? 0 : (stage.scrollWidth - stage.clientWidth) / 2; }
}
function fitVisible() { document.querySelectorAll(".iso-stage").forEach((st) => { if (st.querySelector("svg")) fitStage(st); }); }
window.WA.fitVisible = fitVisible;
// 선택한 부품이 화면 가운데 오도록 그림을 옆으로 민다
window.WA.centerOn = (stage, el) => {
  if (!stage.hasAttribute("data-pan") || !el) return;
  const s = stage.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  stage.scrollTo({ left: stage.scrollLeft + (r.left + r.width / 2) - (s.left + s.width / 2), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
};
document.querySelectorAll(".iso-stage").forEach((stage) => {
  stage.addEventListener("scroll", () => { if (stage.dataset.auto) { delete stage.dataset.auto; return; } stage.dataset.panned = "1"; stage.closest(".iso-plate").classList.add("panned"); }, { passive: true });
});
window.addEventListener("wa:view", () => requestAnimationFrame(fitVisible));
narrow.addEventListener("change", fitVisible);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitVisible);
requestAnimationFrame(fitVisible);

// ── 부품 말풍선: [data-tip] 위에 마우스를 올리면 [이름, 단계, 설명] ──
window.WA.tips = (stage, bubble, tips) => {
  const svg = stage.querySelector("svg");
  const plate = stage.closest(".iso-plate");
  const e2 = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  let on = null;
  const move = (e) => {
    const box = plate.getBoundingClientRect();
    const w = bubble.offsetWidth, h = bubble.offsetHeight;
    const x = Math.max(8, Math.min(box.width - w - 8, e.clientX - box.left - w / 2));
    let y = e.clientY - box.top - h - 18;
    const below = y < 8;
    if (below) y = e.clientY - box.top + 22;
    bubble.classList.toggle("below", below);
    bubble.style.setProperty("--arrow", `${e.clientX - box.left - x}px`);
    bubble.style.transform = `translate(${x}px, ${y}px)`;
  };
  svg.addEventListener("pointermove", (e) => {
    const g = e.target.closest("[data-tip]");
    if (!g || !tips[g.dataset.tip]) { bubble.hidden = true; on = null; return; }
    if (g !== on) {
      const [name, step, text] = tips[g.dataset.tip](g);
      bubble.innerHTML = `<span class="bubble-step">${e2(step)}</span><b>${e2(name)}</b><span>${e2(text)}</span>`;
      bubble.hidden = false;
      on = g;
    }
    move(e);
  });
  svg.addEventListener("pointerleave", () => { bubble.hidden = true; on = null; });
};

window.WA.boot = () => {
  const first = window.WA.initial.name;
  loadFig(first).then(() => {
    const rest = names.filter((n) => n !== first);
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200));
    idle(() => rest.reduce((p, n) => p.then(() => loadFig(n)), Promise.resolve()));
  });
};