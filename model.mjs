// 애주가 에디션의 수치 모델. 빌드와 페이지가 같은 코드를 쓴다(페이지에는 export를 지우고 인라인).
// 모든 값은 업계에서 흔히 인용되는 대략값이며, 증류소·배치마다 다르다.

// ── 1. 증류 컷 ───────────────────────────────────────────────────────
// 스피릿 스틸 한 번 돌릴 때, 흘러나오는 증류액의 도수(%ABV) - 시간 비율(0~1)
export const RUN = [[0, 86], [0.04, 82], [0.1, 76.5], [0.2, 73.5], [0.3, 70.5], [0.4, 67], [0.5, 62.5], [0.6, 56], [0.7, 46], [0.8, 33], [0.9, 17], [1, 2]];
export function abvAt(t) {
  t = Math.max(0, Math.min(1, t));
  for (let i = 1; i < RUN.length; i++) {
    const [t0, a0] = RUN[i - 1], [t1, a1] = RUN[i];
    if (t <= t1) { const u = (t - t0) / (t1 - t0); const s = u * u * (3 - 2 * u); return a0 + (a1 - a0) * (0.35 * u + 0.65 * s); }
  }
  return RUN[RUN.length - 1][1];
}
// 도수가 처음으로 a 아래로 떨어지는 시점
export function timeAt(a) {
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (abvAt(m) > a) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
export function cutStats(start, end) {
  const t0 = timeAt(start), t1 = timeAt(end);
  let sum = 0; const n = 60;
  for (let i = 0; i < n; i++) sum += abvAt(t0 + ((t1 - t0) * (i + 0.5)) / n);
  return { t0, t1, heart: t1 - t0, abv: sum / n, heads: t0, tails: 1 - t1 };
}
export const phaseOf = (t, start, end) => { const a = abvAt(t); return a > start ? "heads" : a >= end ? "heart" : "tails"; };
export const CUTS = [
  { id: "standard", ko: "표준 스페이사이드", start: 75, end: 64, note: "과일·꽃 에스테르를 넉넉히 받고, 무거운 기름 성분이 오기 전에 끊어요. 많은 스페이사이드 증류소가 이 근처예요.", taste: ["사과·배", "꿀", "몰트"] },
  { id: "light", ko: "좁은 컷 · 가볍게", start: 75, end: 68, note: "하트를 짧게 받아 아주 깨끗하고 섬세해요. 대신 한 번에 받는 양이 줄고, 숙성에서 얻을 바탕이 가벼워요.", taste: ["꽃", "시트러스", "가벼운 바디"] },
  { id: "peated", ko: "피트 몰트 · 늦은 컷", start: 73, end: 60, note: "피트의 페놀 성분은 무거워서 증류 후반에 많이 나와요. 아일라 증류소들은 일부러 늦게 끊어 연기를 더 붙잡아요.", taste: ["훈연", "요오드", "바다"] },
  { id: "heavy", ko: "넓은 컷 · 묵직하게", start: 77, end: 58, note: "앞뒤를 모두 넓게 받아 기름지고 '미티(meaty)'한 원액이 돼요. 긴 숙성과 셰리 캐스크를 잘 버텨요.", taste: ["고기 육즙", "왁스", "유황"] },
];
export const PHASES = {
  heads: { ko: "헤드 (포어샷)", en: "HEADS", smell: "매니큐어·본드 같은 날카로운 냄새", why: "끓는점이 낮은 아세트알데하이드, 아세트산 에틸, 메탄올이 먼저 나와요.", to: "페인트 리시버로 → 다음 증류에 다시 넣어요" },
  heart: { ko: "하트 (스피릿 컷)", en: "HEART", smell: "과일·꽃·몰트, 맑고 달콤한 향", why: "에탄올과 향긋한 에스테르가 가장 좋은 균형으로 나오는 구간이에요.", to: "스피릿 리시버로 → 물을 조금 타서 오크통에 넣어요" },
  tails: { ko: "테일 (페인트)", en: "TAILS", smell: "젖은 판지·땀·기름 냄새", why: "끓는점이 높은 퓨젤 오일과 지방산이 늘어나요. 피트 페놀도 이쪽에 몰려 있어요.", to: "페인트 리시버로 → 다음 증류에 다시 넣어요" },
};

// ── 2. 숙성 ──────────────────────────────────────────────────────────
export const CASKS = [
  { id: "quarter", ko: "쿼터 캐스크", en: "QUARTER", litres: 125, note: "작은 통이라 술이 닿는 나무 면적이 넓어 숙성이 빨라요." },
  { id: "barrel", ko: "버번 배럴", en: "BARREL", litres: 200, note: "버번을 한 번 담았던 미국산 화이트 오크 통. 스카치의 대부분이 여기서 익어요." },
  { id: "hogshead", ko: "혹스헤드", en: "HOGSHEAD", litres: 250, note: "배럴을 풀어 판재를 더해 다시 짠 통. 조금 더 천천히, 고르게 익어요." },
  { id: "butt", ko: "셰리 벗", en: "BUTT", litres: 500, note: "셰리를 담았던 유럽산 오크의 큰 통. 말린 과일·향신료 색이 짙게 배요." },
];
// 나무 접촉 면적 / 부피 (배럴 = 1): 비슷한 모양이면 부피의 -1/3 제곱에 비례
export const contactOf = (litres) => Math.pow(200 / litres, 1 / 3);
export const CLIMATES = [
  { id: "scotland", ko: "스코틀랜드 더니지 창고", short: "스코틀랜드", angel: 2, drift: -0.2, entry: 63.5, speed: 1, temp: "8~14℃", rh: "습함 (80%↑)", note: "서늘하고 습해서 물보다 알코올이 조금 더 빨리 날아가요. 도수가 해마다 조금씩 내려가요." },
  { id: "kentucky", ko: "켄터키 릭하우스 위층", short: "켄터키", angel: 4.5, drift: 0.6, entry: 62.5, speed: 2.2, temp: "여름 40℃ 안팎", rh: "건조", note: "여름이 덥고 건조해 물이 더 빨리 날아가요. 그래서 위층 통은 오히려 도수가 올라가요." },
  { id: "taiwan", ko: "대만 아열대 창고", short: "대만", angel: 10, drift: -0.3, entry: 63, speed: 3.2, temp: "여름 30℃↑", rh: "매우 습함", note: "더위 덕에 나무와의 반응이 아주 빨라요. 대신 해마다 10% 안팎이 증발해 오래 두기 어려워요." },
];
export const CHARS = [
  { n: 1, sec: 15, ko: "#1 · 약 15초" },
  { n: 2, sec: 30, ko: "#2 · 약 30초" },
  { n: 3, sec: 35, ko: "#3 · 약 35초" },
  { n: 4, sec: 55, ko: "#4 · 약 55초 (앨리게이터)" },
];
export const PREV = [
  { id: "bourbon", ko: "버번 (아메리칸 오크)", tint: "#d39a3e", notes: ["바닐라", "코코넛", "꿀"] },
  { id: "oloroso", ko: "올로로소 셰리 (유러피언 오크)", tint: "#8a3b1c", notes: ["건포도", "호두", "시나몬"] },
  { id: "px", ko: "PX 셰리", tint: "#5a2412", notes: ["대추야자", "흑설탕", "초콜릿"] },
  { id: "mizunara", ko: "미즈나라 (일본 참나무)", tint: "#b98a4a", notes: ["백단향", "향", "코코넛"] },
];
export function ageStats(years, cask, climate) {
  const keep = Math.pow(1 - climate.angel / 100, years);
  const abv = Math.max(40, Math.min(75, climate.entry + climate.drift * years));
  // 나무 영향(색·향)의 대략적인 진행도: 빨리 오르다 서서히 포화
  const wood = 1 - Math.exp(-(years * climate.speed * contactOf(cask.litres)) / 12);
  return { keep, litres: cask.litres * keep, lost: cask.litres * (1 - keep), abv, wood, scotland: years * climate.speed * contactOf(cask.litres) };
}

// ── 3. 피트 ──────────────────────────────────────────────────────────
// 몰트(맥아) 단계의 페놀 ppm. 흔히 인용되는 대표값이며 배치마다 다르다.
export const PEATS = [
  { id: "glenfiddich", ko: "글렌피딕", region: "스페이사이드", ppm: 0, note: "피트를 쓰지 않은 맥아. 비교용 기준이에요." },
  { id: "springbank", ko: "스프링뱅크", region: "캠벨타운", ppm: 12, note: "직접 플로어 몰팅. 은은한 연기에 짭짤한 기름기." },
  { id: "talisker", ko: "탈리스커", region: "스카이섬", ppm: 20, note: "후추처럼 톡 쏘는 연기와 바닷바람." },
  { id: "bowmore", ko: "보모어", region: "아일라", ppm: 25, note: "아일라 몰트 중 연기가 덜한 편. 열대과일 향과 연기." },
  { id: "caol-ila", ko: "쿨일라", region: "아일라", ppm: 35, note: "깨끗하고 기름진 연기. 생산량 대부분이 블렌디드 스카치에 들어가요." },
  { id: "lagavulin", ko: "라가불린", region: "아일라", ppm: 35, note: "증류를 천천히 해 묵직하고 단맛이 있는 연기." },
  { id: "laphroaig", ko: "라프로익", region: "아일라", ppm: 45, note: "요오드·소독약·해초 냄새가 뚜렷해요. 취향이 크게 갈려요." },
  { id: "kilchoman", ko: "킬호만", region: "아일라", ppm: 50, note: "보리 재배부터 직접 하는 농장 증류소. 레몬 향과 연기." },
  { id: "ardbeg", ko: "아드벡", region: "아일라", ppm: 55, note: "강한 연기와 함께 레몬·민트 같은 단맛이 있어요." },
  { id: "octomore", ko: "옥토모어", region: "아일라", ppm: 309, note: "브룩라디 증류소에서 피트를 아주 강하게 만든 시리즈. 309 ppm은 08.3 배치 기준이고, 배치마다 수치가 달라요." },
];
export const PPM_MAX = 320;
// 다이얼 눈금은 제곱근: 0~60 사이가 넓게 보이게
export const ppmAngle = (ppm) => Math.sqrt(Math.max(0, Math.min(PPM_MAX, ppm)) / PPM_MAX);

// ── 4. 테이스팅 ──────────────────────────────────────────────────────
export const dilute = (abv, ml, water) => (abv * ml) / (ml + water);
export const waterFor = (abv, ml, target) => Math.max(0, (abv * ml) / target - ml);
export const HAZE_BELOW = 46; // 냉각 여과를 안 한 위스키는 이 도수 아래, 차가울 때 뿌옇게 흐려질 수 있다
export const NOSE_AT = 20; // 블렌더들이 노징할 때 흔히 맞추는 도수
export const DRAMS = [
  { id: "cs", ko: "캐스크 스트렝스", abv: 58.4, ncf: true, note: "통에서 꺼낸 그대로. 물을 몇 방울씩 타며 향이 열리는 걸 느껴 보세요." },
  { id: "46", ko: "46% 비냉각여과", abv: 46, ncf: true, note: "냉각 여과 없이 병입할 수 있는 가장 흔한 도수예요. 물을 타면 살짝 흐려질 수 있어요." },
  { id: "43", ko: "43% 표준", abv: 43, ncf: false, note: "냉각 여과를 거쳐 물을 타도 맑게 유지돼요." },
  { id: "40", ko: "40% 법정 최저", abv: 40, ncf: false, note: "스카치·버번이 병입할 수 있는 가장 낮은 도수예요. 물은 아주 조금만." },
];
