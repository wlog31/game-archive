import { practice, report } from "../../runtime.js";
export const meta = {
  category: 'record',
  id: "equation-balance",
  subject: "common1",
  type: "games",
  title: "방정식 저울",
  summary: "일차방정식의 양변에 같은 연산을 적용하며 저울을 맞추고, 마지막 x 값을 찾아 연속 정답 기록을 올립니다.",
  mark: "x",
  hash: "#equation-balance",
  stylesheet: "./games/items/equation-balance/style.css",
  standalone: "./games/items/equation-balance/standalone.html"
};

const rounds = [
  {
    equation: "2x + 6 = 14",
    answer: 4,
    stages: [
      {
        left: { x: 2, constant: 6 },
        right: 14,
        prompt: "상수 6을 없애려면 어떤 연산을 양변에 해야 할까요?",
        correct: "양변에서 6 빼기",
        options: ["양변에서 6 빼기", "양변에 6 더하기", "양변을 2로 나누기"],
        note: "2x + 6 - 6 = 14 - 6"
      },
      {
        left: { x: 2, constant: 0 },
        right: 8,
        prompt: "2x = 8에서 x만 남기려면?",
        correct: "양변을 2로 나누기",
        options: ["양변에 2 곱하기", "양변을 2로 나누기", "양변에서 2 빼기"],
        note: "2x ÷ 2 = 8 ÷ 2"
      }
    ],
    answerOptions: [2, 4, 8]
  },
  {
    equation: "3x + 4 = 19",
    answer: 5,
    stages: [
      {
        left: { x: 3, constant: 4 },
        right: 19,
        prompt: "먼저 +4를 지우는 연산을 고르세요.",
        correct: "양변에서 4 빼기",
        options: ["양변에서 4 빼기", "양변을 3으로 나누기", "양변에 4 더하기"],
        note: "3x + 4 - 4 = 19 - 4"
      },
      {
        left: { x: 3, constant: 0 },
        right: 15,
        prompt: "3x = 15를 x = ? 꼴로 바꾸려면?",
        correct: "양변을 3으로 나누기",
        options: ["양변을 3으로 나누기", "양변에서 3 빼기", "양변에 3 더하기"],
        note: "3x ÷ 3 = 15 ÷ 3"
      }
    ],
    answerOptions: [3, 5, 15]
  },
  {
    equation: "5x - 7 = 18",
    answer: 5,
    stages: [
      {
        left: { x: 5, constant: -7 },
        right: 18,
        prompt: "-7을 없애려면 어떤 연산이 필요할까요?",
        correct: "양변에 7 더하기",
        options: ["양변에서 7 빼기", "양변에 7 더하기", "양변을 5로 나누기"],
        note: "5x - 7 + 7 = 18 + 7"
      },
      {
        left: { x: 5, constant: 0 },
        right: 25,
        prompt: "5x = 25에서 x의 계수를 1로 만드세요.",
        correct: "양변을 5로 나누기",
        options: ["양변을 5로 나누기", "양변에 5 곱하기", "양변에서 5 빼기"],
        note: "5x ÷ 5 = 25 ÷ 5"
      }
    ],
    answerOptions: [4, 5, 7]
  },
  {
    equation: "4x + 9 = 33",
    answer: 6,
    stages: [
      {
        left: { x: 4, constant: 9 },
        right: 33,
        prompt: "+9를 먼저 정리해 봅시다.",
        correct: "양변에서 9 빼기",
        options: ["양변에서 9 빼기", "양변을 4로 나누기", "양변에 9 더하기"],
        note: "4x + 9 - 9 = 33 - 9"
      },
      {
        left: { x: 4, constant: 0 },
        right: 24,
        prompt: "4x = 24의 양변에 같은 연산을 하세요.",
        correct: "양변을 4로 나누기",
        options: ["양변에서 4 빼기", "양변을 4로 나누기", "양변에 4 더하기"],
        note: "4x ÷ 4 = 24 ÷ 4"
      }
    ],
    answerOptions: [6, 8, 24]
  },
  {
    equation: "6x - 5 = 31",
    answer: 6,
    stages: [
      {
        left: { x: 6, constant: -5 },
        right: 31,
        prompt: "-5를 없애고 6x만 남기세요.",
        correct: "양변에 5 더하기",
        options: ["양변에 5 더하기", "양변에서 5 빼기", "양변을 6으로 나누기"],
        note: "6x - 5 + 5 = 31 + 5"
      },
      {
        left: { x: 6, constant: 0 },
        right: 36,
        prompt: "마지막으로 x 하나의 무게를 구합니다.",
        correct: "양변을 6으로 나누기",
        options: ["양변에 6 더하기", "양변을 6으로 나누기", "양변에서 6 빼기"],
        note: "6x ÷ 6 = 36 ÷ 6"
      }
    ],
    answerOptions: [5, 6, 9]
  }
];

const state = {
  roundIndex: 0,
  stageIndex: 0,
  score: 0,
  streak: 0,
  solvedRounds: new Set(),
  locked: false
};

export function render() {
  return `
    <section class="form-section equation-balance playground-content-page is-active" aria-labelledby="equationBalanceTitle">
      <div class="section-title-row">
        <div>
          <p class="eyebrow">Common Math Game</p>
          <h3 id="equationBalanceTitle">방정식 저울</h3>
        </div>
        <div class="equation-page-actions">
          <nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">매스버스 놀이터</button><button class="secondary small-button" data-nav="home" type="button">홈</button></nav>
          <span class="current-record" data-score data-screen="play">0점</span>
        </div>
      </div>
      <section class="game-setup" data-screen="setup">
        <p class="eyebrow">양변에 같은 연산, 수평은 그대로</p>
        <h2>일차방정식 5문제</h2>
        <p>저울의 양쪽에 같은 연산을 적용해 x만 남기고, 마지막에 x의 값을 고릅니다. 연속으로 맞힐수록 점수가 더 올라가고, 틀리면 점수가 조금 깎여요.</p>
        <ol class="game-setup-list">
          ${rounds.map((round) => `<li><b>${round.equation}</b></li>`).join("")}
        </ol>
        <button class="primary" data-start type="button">게임 시작 →</button>
      </section>
      <div class="equation-game-layout" data-screen="play">
        <section class="equation-board" aria-label="방정식 저울">
          <div class="equation-head">
            <span data-round>1 / 5</span>
            <strong data-equation>2x + 6 = 14</strong>
          </div>
          <div class="balance-scale" data-balance>
            <div class="scale-pan left-pan">
              <span>왼쪽</span>
              <div class="pan-blocks" data-left-pan></div>
            </div>
            <div class="scale-post" aria-hidden="true"></div>
            <div class="scale-pan right-pan">
              <span>오른쪽</span>
              <div class="pan-blocks" data-right-pan></div>
            </div>
          </div>
          <div class="equation-status">
            <span data-step>1단계</span>
            <span data-streak>연속 0</span>
          </div>
        </section>
        <section class="equation-workbench" aria-label="풀이 선택">
          <p class="equation-prompt" data-prompt></p>
          <div class="operation-grid" data-options></div>
          <div class="answer-grid" data-answer-options hidden></div>
          <div class="equation-note" data-note>양변에 같은 연산을 해야 저울이 계속 수평을 유지합니다.</div>
          <div class="equation-actions">
            <button class="secondary" data-next type="button">다음 문제</button>
            <button class="secondary" data-reset type="button">처음부터</button>
          </div>
          <p class="equation-feedback" data-feedback aria-live="polite"></p>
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

  function round() {
    return rounds[state.roundIndex];
  }

  function stage() {
    return round().stages[state.stageIndex];
  }

  function setFeedback(message, status = "") {
    const feedback = $("[data-feedback]");
    feedback.textContent = message;
    feedback.classList.remove("is-correct", "is-wrong");
    if (status) feedback.classList.add(status);
  }

  function block(label, className = "") {
    return `<span class="equation-block ${className}">${label}</span>`;
  }

  function drawPanBlocks(side) {
    if (typeof side === "number") return block(String(side), "number-block");
    if (side.x !== undefined) {
      const xBlocks = Array.from({ length: side.x }, () => block("x", "x-block")).join("");
      const constant = side.constant
        ? block(side.constant > 0 ? `+${side.constant}` : String(side.constant), side.constant > 0 ? "plus-block" : "minus-block")
        : "";
      return `${xBlocks}${constant}`;
    }
    return block(String(side.value), "number-block");
  }

  function drawOptions() {
    const currentRound = round();
    const isAnswerStage = state.stageIndex >= currentRound.stages.length;
    const options = $("[data-options]");
    const answerOptions = $("[data-answer-options]");

    options.hidden = isAnswerStage;
    answerOptions.hidden = !isAnswerStage;

    if (isAnswerStage) {
      answerOptions.innerHTML = currentRound.answerOptions.map((value) =>
        `<button class="answer-button" data-answer="${value}" type="button">x = ${value}</button>`
      ).join("");
      options.innerHTML = "";
      return;
    }

    options.innerHTML = stage().options.map((option) =>
      `<button class="operation-button" data-operation="${option}" type="button">${option}</button>`
    ).join("");
    answerOptions.innerHTML = "";
  }

  function draw() {
    if (state.solvedRounds.size === rounds.length) report(root, 'win', state.score);
    const currentRound = round();
    const isAnswerStage = state.stageIndex >= currentRound.stages.length;
    const visual = isAnswerStage
      ? {
          left: { x: 1, constant: 0 },
          right: { value: currentRound.answer },
          prompt: "저울이 말해 주는 x 값을 고르세요.",
          note: `정리된 식은 x = ${currentRound.answer} 입니다.`
        }
      : stage();

    $("[data-round]").textContent = `${state.roundIndex + 1} / ${rounds.length}`;
    $("[data-equation]").textContent = currentRound.equation;
    $("[data-score]").textContent = `${state.score}점`;
    $("[data-step]").textContent = isAnswerStage ? "정답 선택" : `${state.stageIndex + 1}단계`;
    $("[data-streak]").textContent = `연속 ${state.streak}`;
    $("[data-prompt]").textContent = visual.prompt;
    $("[data-note]").textContent = visual.note;
    $("[data-left-pan]").innerHTML = drawPanBlocks(visual.left);
    $("[data-right-pan]").innerHTML = drawPanBlocks(visual.right);
    $("[data-balance]").classList.toggle("is-solved", isAnswerStage);
    drawOptions();
  }

  function advanceRound() {
    state.roundIndex = (state.roundIndex + 1) % rounds.length;
    state.stageIndex = 0;
    state.locked = false;
    setFeedback("");
    draw();
  }

  function resetGame() {
    state.roundIndex = 0;
    state.stageIndex = 0;
    state.score = 0;
    state.streak = 0;
    state.solvedRounds = new Set();
    state.locked = false;
    setFeedback("");
    draw();
  }

  $("[data-start]").addEventListener("click", () => {
    resetGame();
    showScreen("play");
  });
  $(".game-nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-nav]");
    if (!button) return;
    if (button.dataset.nav === "setup") showScreen("setup");
    else if (button.dataset.nav === "playground") backToCatalog?.();
    else goHome?.();
  });
  $("[data-next]").addEventListener("click", advanceRound);
  $("[data-reset]").addEventListener("click", resetGame);
  $("[data-options]").addEventListener("click", (event) => {
    const button = event.target.closest("[data-operation]");
    if (!button || state.locked) return;

    if (button.dataset.operation === stage().correct) {
      state.stageIndex += 1;
      state.score += 10 + state.streak * 2;
      state.streak += 1;
      setFeedback("좋아요. 양변에 같은 연산을 해서 저울이 그대로 수평입니다.", "is-correct");
      draw();
      return;
    }

    state.streak = 0;
    state.score = Math.max(0, state.score - 3);
    setFeedback("저울이 기울었어요. 상수를 먼저 없앨지, 계수를 나눌지 다시 살펴보세요.", "is-wrong");
    draw();
  });
  $("[data-answer-options]").addEventListener("click", (event) => {
    const button = event.target.closest("[data-answer]");
    if (!button || state.locked) return;

    if (Number(button.dataset.answer) === round().answer) {
      state.score += 20 + state.streak * 2;
      state.streak += 1;
      state.solvedRounds.add(state.roundIndex);
      state.locked = true;
      setFeedback(`정답입니다. ${round().equation}의 해를 찾았어요.`, "is-correct");
      draw();
      return;
    }

    state.streak = 0;
    state.score = Math.max(0, state.score - 5);
    setFeedback("아직 아닙니다. 마지막으로 남은 식에서 x 하나의 값을 다시 읽어 보세요.", "is-wrong");
    draw();
  });

  draw();
  showScreen("setup", false);
  return null;
}
