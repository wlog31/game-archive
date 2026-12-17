import { practice, report } from "../../runtime.js";
export const meta = {
  category: 'record',
  id: "potion-lab",
  subject: "probability",
  type: "games",
  title: "마법 물약 조합소",
  summary: "주문 조건을 읽고 순열, 조합, 중복순열, 같은 것이 있는 순열, 중복조합 중 어떤 계산이 필요한지 판단해 물약을 완성합니다.",
  mark: "P",
  hash: "#potion-lab",
  stylesheet: "./games/items/potion-lab/style.css",
  standalone: "./games/items/potion-lab/standalone.html"
};

const rounds = [
  {
    concept: "조합",
    title: "별빛 안정제",
    story: "여섯 가지 재료 중 서로 다른 세 가지를 골라 한 병을 완성합니다. 넣는 순서는 맛에 영향을 주지 않습니다.",
    ingredients: ["달꽃", "별소금", "은잎", "구름물", "햇가루", "밤열매"],
    ingredientColors: ["#6c5ce7", "#f7c948", "#b8c4d6", "#47b8e0", "#f59f00", "#7b61ff"],
    pickCount: 3,
    allowRepeat: false,
    answer: 20,
    formula: "6C3 = 6! / (3! × 3!) = 20"
  },
  {
    concept: "순열",
    title: "시간 가속 물약",
    story: "다섯 가지 촉매 중 서로 다른 세 가지를 순서대로 넣어야 합니다. 순서가 바뀌면 전혀 다른 물약이 됩니다.",
    ingredients: ["시계모래", "번개씨", "푸른불", "유리깃", "자석돌"],
    ingredientColors: ["#d6a84f", "#f2c94c", "#2f80ed", "#9bdbff", "#475467"],
    pickCount: 3,
    allowRepeat: false,
    answer: 60,
    formula: "5P3 = 5 × 4 × 3 = 60"
  },
  {
    concept: "중복순열",
    title: "무지개 연막",
    story: "네 가지 색 향료로 세 칸의 연막 주문을 만듭니다. 같은 색을 여러 번 써도 되고, 순서도 중요합니다.",
    ingredients: ["빨강", "파랑", "노랑", "초록"],
    ingredientColors: ["#d64545", "#2f80ed", "#f2c94c", "#27ae60"],
    pickCount: 3,
    allowRepeat: true,
    answer: 64,
    formula: "4^3 = 64"
  },
  {
    concept: "같은 것이 있는 순열",
    title: "쌍둥이 불꽃 주문",
    story: "정해진 네 재료 불꽃, 불꽃, 얼음, 허브를 모두 넣어 배열합니다. 같은 불꽃 두 개는 서로 구별하지 않습니다.",
    ingredients: ["불꽃", "불꽃", "얼음", "허브"],
    ingredientColors: ["#f2994a", "#f2994a", "#56ccf2", "#219653"],
    pickCount: 4,
    allowRepeat: false,
    answer: 12,
    formula: "4! / 2! = 12"
  },
  {
    concept: "중복조합",
    title: "결정 저장고",
    story: "결정 다섯 조각을 세 종류 병에 나누어 담습니다. 같은 병에 여러 조각을 넣을 수 있고, 담는 순서는 보지 않습니다.",
    ingredients: ["태양병", "달병", "별병"],
    ingredientColors: ["#f2c94c", "#6c5ce7", "#56ccf2"],
    pickCount: 5,
    allowRepeat: true,
    answer: 21,
    formula: "3H5 = (3 + 5 - 1)C5 = 7C5 = 21"
  }
];

const state = {
  roundIndex: 0,
  picks: [],
  solvedRounds: new Set()
};

export function render() {
  return `
    <section class="form-section potion-lab playground-content-page is-active" aria-labelledby="potionGameTitle">
      <div class="section-title-row">
        <div>
          <p class="eyebrow">Probability Lab</p>
          <h3 id="potionGameTitle">마법 물약 조합소</h3>
        </div>
        <div class="potion-page-actions">
          <nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">매스버스 놀이터</button><button class="secondary small-button" data-nav="home" type="button">홈</button></nav>
          <span class="current-record" data-score data-screen="play">0 / 5</span>
        </div>
      </div>
      <section class="game-setup" data-screen="setup">
        <p class="eyebrow">주문서를 읽고, 계산법을 고르세요</p>
        <h2>오늘의 주문 5개</h2>
        <p>주문마다 순서가 중요한지, 같은 재료를 다시 쓸 수 있는지 살펴보고 가능한 주문의 수를 구합니다. 재료를 직접 솥에 넣어 보며 생각을 정리할 수 있어요.</p>
        <ol class="game-setup-list">
          ${rounds.map((round) => `<li><b>${round.title}</b> · ${round.concept}</li>`).join("")}
        </ol>
        <button class="primary" data-start type="button">게임 시작 →</button>
      </section>
      <div class="potion-game-layout" data-screen="play">
        <section class="potion-board" aria-label="물약 주문">
          <div class="potion-round-head">
            <span data-concept>조합</span>
            <strong data-title>오늘의 주문</strong>
          </div>
          <p data-story></p>
          <div class="potion-cauldron" data-cauldron aria-label="선택한 재료">
            <div class="cauldron-bowl" data-bowl aria-hidden="true">
              <span class="potion-liquid"></span>
              <span class="potion-glow"></span>
              <span class="potion-spark potion-spark-one"></span>
              <span class="potion-spark potion-spark-two"></span>
              <span class="potion-spark potion-spark-three"></span>
            </div>
            <p class="potion-visual-label" data-visual-label>재료를 넣으면 별빛 안정제가 모습을 바꿉니다.</p>
            <div class="potion-slots" data-slots></div>
          </div>
          <div class="potion-actions">
            <button class="secondary small-button" data-undo type="button">되돌리기</button>
            <button class="secondary small-button" data-clear type="button">비우기</button>
          </div>
        </section>
        <section class="potion-workbench" aria-label="경우의 수 계산">
          <div class="ingredient-tray" data-tray></div>
          <label>가능한 주문 수
            <input data-answer inputmode="numeric" autocomplete="off" placeholder="숫자만 입력" />
          </label>
          <div class="potion-formula" data-formula>힌트를 열면 계산 구조가 보입니다.</div>
          <div class="potion-actions">
            <button class="primary" data-check type="button">정답 확인</button>
            <button class="secondary" data-next type="button">다음 주문</button>
          </div>
          <p class="potion-feedback" data-feedback aria-live="polite"></p>
        </section>
      </div>
    </section>
  `;
}

export function mount(root, { backToCatalog, goHome } = {}) {
  const $ = (selector) => root.querySelector(selector);

  // 준비 화면과 게임 화면을 서로 다른 화면처럼 전환한다.
  function showScreen(name, scroll = true) {
    root.querySelectorAll("[data-screen]").forEach((el) => { el.hidden = el.dataset.screen !== name; });
    $('[data-nav="setup"]').hidden = name === "setup";
    if (scroll) root.scrollIntoView({ block: "start" });
  }

  function startGame() {
    state.roundIndex = 0;
    state.solvedRounds = new Set();
    resetRound();
    showScreen("play");
  }

  function round() {
    return rounds[state.roundIndex];
  }

  function useCount(ingredient, index) {
    if (round().concept === "같은 것이 있는 순열") {
      return state.picks.filter((pick) => pick.index === index).length;
    }
    return state.picks.filter((pick) => pick.label === ingredient).length;
  }

  function canPick(ingredient, index) {
    if (state.picks.length >= round().pickCount) return false;
    if (round().allowRepeat) return true;
    return useCount(ingredient, index) === 0;
  }

  function mixColors(colors) {
    if (!colors.length) return { primary: "#9bd9d2", secondary: "#e9f7f5", accent: "#f7c948" };
    const rgb = colors.map((hex) => Number.parseInt(hex.slice(1), 16));
    const parts = rgb.reduce((sum, value) => ({
      r: sum.r + ((value >> 16) & 255),
      g: sum.g + ((value >> 8) & 255),
      b: sum.b + (value & 255)
    }), { r: 0, g: 0, b: 0 });
    const toHex = (value) => Math.round(value / colors.length).toString(16).padStart(2, "0");
    return {
      primary: `#${toHex(parts.r)}${toHex(parts.g)}${toHex(parts.b)}`,
      secondary: colors[colors.length - 1],
      accent: colors[0]
    };
  }

  function renderVisual() {
    const colors = state.picks.map((pick) => pick.color);
    const mixed = mixColors(colors);
    const isComplete = round().title === "별빛 안정제" && state.picks.length === round().pickCount;
    $("[data-bowl]").style.setProperty("--potion-primary", mixed.primary);
    $("[data-bowl]").style.setProperty("--potion-secondary", mixed.secondary);
    $("[data-bowl]").style.setProperty("--potion-accent", mixed.accent);
    $("[data-bowl]").dataset.picks = String(state.picks.length);
    $("[data-bowl]").classList.toggle("is-complete", isComplete);
    $("[data-cauldron]").classList.toggle("is-complete", isComplete);
    $("[data-visual-label]").textContent = isComplete
      ? "별빛 안정제가 완성되었습니다."
      : state.picks.length
        ? `${state.picks.map((pick) => pick.label).join(" + ")} 기운이 섞인 ${round().title}`
        : `재료를 넣으면 ${round().title}가 모습을 바꿉니다.`;
  }

  function draw() {
    if (state.solvedRounds.size === rounds.length) report(root, 'win', rounds.length);
    const current = round();
    const isSolved = state.solvedRounds.has(state.roundIndex);
    $("[data-concept]").textContent = current.concept;
    $("[data-title]").textContent = `${state.roundIndex + 1}. ${current.title}`;
    $("[data-story]").textContent = current.story;
    $("[data-score]").textContent = `${state.solvedRounds.size} / ${rounds.length}`;
    $("[data-answer]").value = isSolved ? String(current.answer) : $("[data-answer]").value;
    $("[data-formula]").textContent = isSolved ? current.formula : "힌트를 열면 계산 구조가 보입니다.";
    renderVisual();
    $("[data-slots]").innerHTML = Array.from({ length: current.pickCount }, (_, index) => {
      const pick = state.picks[index];
      return `<span class="potion-slot ${pick ? "is-filled" : ""}">${pick ? pick.label : `${index + 1}번째`}</span>`;
    }).join("");
    $("[data-tray]").innerHTML = current.ingredients.map((ingredient, index) => {
      const disabled = !canPick(ingredient, index);
      const suffix = current.allowRepeat ? "" : useCount(ingredient, index) ? " · 사용" : "";
      return `<button class="ingredient-button" type="button" data-ingredient="${ingredient}" data-index="${index}" ${disabled ? "disabled" : ""}>${ingredient}${suffix}</button>`;
    }).join("");
  }

  function resetRound() {
    state.picks = [];
    $("[data-answer]").value = "";
    $("[data-feedback]").textContent = "";
    $("[data-feedback]").classList.remove("is-correct", "is-wrong");
    draw();
  }

  $("[data-start]").addEventListener("click", startGame);
  $(".game-nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-nav]");
    if (!button) return;
    if (button.dataset.nav === "setup") showScreen("setup");
    else if (button.dataset.nav === "playground") backToCatalog?.();
    else goHome?.();
  });
  $("[data-tray]").addEventListener("click", (event) => {
    const button = event.target.closest("[data-ingredient]");
    if (!button || !canPick(button.dataset.ingredient, Number(button.dataset.index))) return;
    state.picks.push({
      label: button.dataset.ingredient,
      index: Number(button.dataset.index),
      color: round().ingredientColors?.[Number(button.dataset.index)] || "#1b998b"
    });
    draw();
  });
  $("[data-undo]").addEventListener("click", () => {
    state.picks.pop();
    draw();
  });
  $("[data-clear]").addEventListener("click", resetRound);
  $("[data-next]").addEventListener("click", () => {
    state.roundIndex = (state.roundIndex + 1) % rounds.length;
    resetRound();
  });
  $("[data-check]").addEventListener("click", () => {
    const answer = Number($("[data-answer]").value.trim());
    const feedback = $("[data-feedback]");
    feedback.classList.remove("is-correct", "is-wrong");
    $("[data-formula]").textContent = round().formula;
    if (answer === round().answer) {
      state.solvedRounds.add(state.roundIndex);
      draw();
      feedback.textContent = "정답입니다. 이 주문은 조합소 장부에 기록됐어요.";
      feedback.classList.add("is-correct");
      return;
    }
    feedback.textContent = "아직 달라요. 순서가 중요한지, 같은 재료를 다시 쓸 수 있는지 먼저 살펴보세요.";
    feedback.classList.add("is-wrong");
  });
  $("[data-answer]").addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      $("[data-check]").click();
    }
  });

  draw();
  showScreen("setup", false);
  return null;
}
