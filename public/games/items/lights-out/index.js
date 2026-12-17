import { practice, report } from "../../runtime.js";
import {
  MAX_SIZE, MIN_SIZE, bitOf, cellLabel, createPuzzle, emptyBoard, isLit, isSolved,
  litCount, minPresses, pressCell, pressList, solve, toBinary, toggleCell
} from "./engine.js";

export const meta = {
  id: "lights-out",
  category: 'record',
  type: "games",
  title: "라이츠 아웃",
  summary: "칸을 누르면 그 칸과 상하좌우 전구가 함께 반전됩니다. 최소 횟수로 모든 불을 꺼 보세요. XOR로 움직이는 퍼즐.",
  mark: "💡",
  hash: "#lights-out",
  stylesheet: "./games/items/lights-out/style.css",
  standalone: "./games/items/lights-out/standalone.html"
};

const DIFFICULTY_LABEL = { easy: "쉬움", normal: "보통", hard: "어려움" };

export function render() {
  return `
    <section class="lights-out playground-content-page is-active" aria-labelledby="lightsOutTitle">
      <header class="lo-header">
        <div><p class="eyebrow">Logic Puzzle</p><strong class="lo-brand">MATHVERSE <span>MATH PLAY</span></strong></div>
        <div class="lo-header-actions"><nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">매스버스 놀이터</button><button class="secondary small-button" data-nav="home" type="button">홈</button></nav><span class="lo-badge" data-lo="badge">1인 퍼즐 · 5×5</span></div>
      </header>

      <div data-screen="setup">
        <section class="lo-intro">
          <p class="eyebrow">모든 불을 꺼라</p>
          <h1 id="lightsOutTitle">라이츠 <span>아웃</span></h1>
          <p>격자 위 전구 몇 개가 켜져 있습니다. 한 칸을 누르면 <b>그 칸과 상하좌우 칸</b>의 전구가 켜짐 ↔ 꺼짐으로 뒤바뀝니다. 가능한 한 적게 눌러 모든 불을 끄세요. 같은 칸을 두 번 누르면 원래대로 돌아오고, 누르는 순서는 결과에 상관이 없다는 사실이 풀이의 열쇠입니다.</p>
        </section>

        <section class="lo-panel lo-setup">
          <h2>새 퍼즐 준비</h2>
          <div class="lo-fields">
            <label>판 크기<select data-lo="size">${Array.from({ length: MAX_SIZE - MIN_SIZE + 1 }, (_, i) => MIN_SIZE + i).map((n) => `<option value="${n}" ${n === 5 ? "selected" : ""}>${n}×${n}</option>`).join("")}</select></label>
            <label>난이도<select data-lo="difficulty"><option value="easy">쉬움 · 조금만 누르면 풀림</option><option value="normal" selected>보통</option><option value="hard">어려움 · 많이 섞인 판</option></select></label>
          </div>
          <p class="lo-muted">무작위 퍼즐은 모든 불이 꺼진 판에서 몇 칸을 눌러 만들기 때문에 언제나 풀 수 있습니다. 게임 중에 <b>판 직접 그리기</b>를 켜면 원하는 모양을 그려 볼 수도 있습니다.</p>
          <button class="primary" data-lo="start" type="button">퍼즐 시작 →</button>
        </section>
      </div>

      <section data-screen="play" hidden>
        <div class="lo-stats" data-lo="stats"></div>
        <div class="lo-layout">
          <section class="lo-panel lo-board-panel">
            <p class="lo-status" data-lo="status" role="status" aria-live="polite"></p>
            <div class="lo-board" data-lo="board" role="grid" aria-label="라이츠 아웃 판"></div>
            <div class="lo-actions">
              <button class="secondary" data-lo="undo" type="button">한 번 무르기</button>
              <button class="secondary" data-lo="reset" type="button">처음 판으로</button>
              <button class="secondary" data-lo="hint" type="button">힌트</button>
              <button class="secondary" data-lo="solution" type="button" aria-pressed="false">해답 보기</button>
            </div>
            <div class="lo-actions">
              <button class="secondary" data-lo="edit" type="button" aria-pressed="false">판 직접 그리기</button>
              <button class="secondary" data-lo="new" type="button">새 퍼즐</button>
              <button class="secondary" data-lo="restart" type="button">설정 바꾸기</button>
            </div>
            <div class="lo-result" data-lo="final" hidden>
              <h3 data-lo="final-title"></h3>
              <p data-lo="final-text"></p>
              <button class="primary" data-lo="next" type="button">다음 퍼즐 →</button>
            </div>
          </section>
          <aside class="lo-panel lo-side">
            <p class="eyebrow">비트로 보기</p>
            <h2>XOR 한 번이면 끝</h2>
            <p class="lo-muted">각 행을 이진수로 쓰면(켜짐 = 1) 한 칸 누르기는 그 행과 위·아래 행에 정해진 무늬를 <b>XOR(⊕)</b>하는 일입니다.</p>
            <div class="lo-bits" data-lo="bits"></div>
            <pre class="lo-code" aria-label="누르기 코드"><code>// 행 r에서 비트 p 칸 누르기
row[r]   ^= (p ^ p&lt;&lt;1 ^ p&gt;&gt;1) &amp; full;
row[r-1] ^= p;
row[r+1] ^= p;</code></pre>
          </aside>
        </div>
      </section>

      <details class="lo-rules">
        <summary>게임 규칙과 수학 이야기</summary>
        <ul>
          <li>칸을 누르면 그 칸과 <b>위·아래·왼쪽·오른쪽</b> 칸의 전구가 반전됩니다(켜짐 ↔ 꺼짐). 가장자리 칸은 이웃이 적습니다.</li>
          <li>모든 전구를 끄면 성공입니다. 화면 위에 표시되는 <b>최소 횟수</b>와 같은 횟수로 끄면 별 세 개!</li>
          <li><b>성질 ①</b> 같은 칸을 두 번 누르면 아무 변화가 없습니다(x ⊕ m ⊕ m = x). 그래서 각 칸은 “누른다 / 안 누른다” 두 가지뿐입니다.</li>
          <li><b>성질 ②</b> XOR는 순서를 바꿔도 결과가 같습니다. 누를 칸들의 <b>집합</b>만 정하면 되고, 순서는 상관없습니다.</li>
          <li><b>불 쫓기 전략</b> 첫 행 다음부터는 “위 행에 켜진 전구 바로 아래 칸을 누른다”를 반복하면 불이 아래로 밀려 내려갑니다. 마지막 행에 남은 무늬를 보고 첫 행을 어떻게 누를지 정하면 됩니다. ‘해답 보기’도 이 방법(첫 행 2ⁿ가지 시험)으로 계산합니다.</li>
          <li><b>풀 수 없는 판</b> 5×5 판에서 가능한 2²⁵가지 무늬 중 풀 수 있는 것은 2²³가지, 즉 <b>4분의 1</b>뿐입니다. ‘판 직접 그리기’로 한 칸만 켜 보면 풀 수 없다는 것을 확인할 수 있습니다. 반대로 3×3, 6×6, 7×7 판은 어떤 무늬든 해답이 꼭 하나 있습니다.</li>
        </ul>
      </details>
    </section>
  `;
}

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const formatTime = (ms) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function mount(root, { backToCatalog, goHome } = {}) {
  const $ = (name) => root.querySelector(`[data-lo="${name}"]`);
  let settings = { size: 5, difficulty: "normal" };
  let start = null;      // 퍼즐 시작 판
  let rows = null;       // 현재 판
  let history = [];      // 누른 칸 기록 [{ r, c, before }]
  let best = null;       // 시작 판의 최소 횟수
  let editing = false;
  let showSolution = false;
  let hintCell = null;
  let solvedAt = null;
  let startedAt = 0;
  let clock = null;

  const n = () => rows.length;
  const solved = () => !editing && isSolved(rows) && history.length > 0;

  function showScreen(screen, scroll = true) {
    root.querySelectorAll("[data-screen]").forEach((el) => { el.hidden = el.dataset.screen !== screen; });
    root.querySelector('[data-nav="setup"]').hidden = screen === "setup";
    if (screen !== "play") stopClock();
    if (scroll) root.scrollIntoView({ block: "start" });
  }

  function stopClock() {
    clearInterval(clock);
    clock = null;
  }

  function startClock() {
    stopClock();
    startedAt = Date.now();
    clock = setInterval(renderStats, 1000);
  }

  function elapsed() {
    return (solvedAt ?? Date.now()) - startedAt;
  }

  function stars() {
    const moves = history.length;
    if (best === null) return 0;
    if (moves <= best) return 3;
    if (moves <= best + Math.max(2, Math.ceil(best * 0.5))) return 2;
    return 1;
  }

  function renderStats() {
    const now = minPresses(rows);
    const items = [
      ["누른 횟수", `${history.length}`],
      ...(practice(root) ? [["최소 횟수", best === null ? "풀 수 없음" : `${best}`]] : []),
      ["켜진 전구", `${litCount(rows)} / ${n() * n()}`],
      ...(practice(root) ? [["지금부터 최소", now === null ? "풀 수 없음" : `${now}`]] : []),
      ["시간", formatTime(elapsed())]
    ];
    $("stats").innerHTML = items.map(([label, value]) => `<div class="lo-stat"><span>${label}</span><strong>${value}</strong></div>`).join("");
  }

  function solutionCells() {
    const s = solve(rows);
    return s ? new Set(pressList(s).map(([r, c]) => `${r},${c}`)) : null;
  }

  function renderBoard() {
    const size = n();
    const board = $("board");
    board.style.setProperty("--lo-n", size);
    board.classList.toggle("is-editing", editing);
    board.classList.toggle("is-solved", solved());
    const marks = showSolution && !editing ? solutionCells() : null;
    const last = history.at(-1);
    const parts = [];
    for (let r = 0; r < size; r += 1) {
      parts.push('<div class="lo-row" role="row">');
      for (let c = 0; c < size; c += 1) {
        const on = isLit(rows, r, c);
        const classes = ["lo-cell", on ? "is-on" : ""];
        if (marks?.has(`${r},${c}`)) classes.push("is-answer");
        if (hintCell && hintCell[0] === r && hintCell[1] === c) classes.push("is-hint");
        if (last && last.r === r && last.c === c && !editing) classes.push("is-last");
        const label = `${cellLabel(r, c)} ${on ? "켜짐" : "꺼짐"}`;
        parts.push(`<button type="button" role="gridcell" class="${classes.join(" ")}" data-r="${r}" data-c="${c}" aria-label="${label}" ${solved() ? "disabled" : ""}><span class="lo-bulb" aria-hidden="true"></span></button>`);
      }
      parts.push("</div>");
    }
    board.innerHTML = parts.join("");
  }

  function renderBits() {
    const size = n();
    const last = editing ? null : history.at(-1);
    const lines = [];
    for (let r = 0; r < size; r += 1) {
      let note = "";
      if (last && Math.abs(last.r - r) <= 1) {
        const p = bitOf(size, last.c);
        const mask = r === last.r ? (p ^ (p << 1) ^ (p >> 1)) & ((1 << size) - 1) : p;
        note = `<span class="lo-bits-op">${toBinary(size, last.before[r])} ⊕ ${toBinary(size, mask)} =</span>`;
      }
      lines.push(`<div class="lo-bits-row ${note ? "is-changed" : ""}"><span class="lo-bits-label">${r + 1}행</span>${note}<code>${toBinary(size, rows[r])}</code></div>`);
    }
    const caption = last ? `방금 누른 <b>${cellLabel(last.r, last.c)}</b> 때문에 바뀐 행` : editing ? "그리기 중: 한 칸씩 비트가 뒤집힙니다" : "칸을 누르면 바뀐 행의 XOR 계산이 표시됩니다";
    $("bits").innerHTML = `<p class="lo-bits-caption">${caption}</p>${lines.join("")}`;
  }

  function statusText() {
    if (editing) {
      const m = minPresses(rows);
      if (isSolved(rows)) return "모든 칸이 꺼져 있습니다. 칸을 눌러 <b>전구 하나씩</b> 켜고 끄며 판을 그려 보세요.";
      if (m === null) return "이 판은 <b>풀 수 없습니다.</b> 어떤 칸들을 눌러도 모든 불을 끌 수 없어요. 전구를 바꿔 보세요.";
      return `이 판은 풀 수 있습니다! 최소 <b>${m}번</b>. ‘그리기 끝내기’를 누르면 이 판으로 시작합니다.`;
    }
    if (solved()) return `모든 불이 꺼졌습니다! <b>${history.length}번</b> 만에 성공.`;
    if (best === null) return "이 판은 풀 수 없는 판입니다. ‘판 직접 그리기’로 다시 그려 보세요.";
    if (!history.length) return "칸을 눌러 그 칸과 상하좌우 전구를 반전시키세요.";
    if (minPresses(rows) === null) return "지금 판은 풀 수 없는 상태입니다.";
    return `켜진 전구 <b>${litCount(rows)}개</b>가 남았습니다.`;
  }

  function renderControls() {
    $("undo").disabled = editing || !history.length || solved();
    $("reset").disabled = editing || !history.length;
    $("hint").disabled = editing || solved() || minPresses(rows) === null;
    $("solution").disabled = editing || solved();
    $("solution").setAttribute("aria-pressed", String(showSolution));
    $("solution").textContent = showSolution ? "해답 숨기기" : "해답 보기";
    $("edit").setAttribute("aria-pressed", String(editing));
    $("edit").textContent = editing ? "그리기 끝내기" : "판 직접 그리기";
    $("edit").disabled = editing && (isSolved(rows) || minPresses(rows) === null);
    $("final").hidden = !solved();
    if (solved()) {
      const k = stars();
      $("final-title").innerHTML = `<span class="lo-stars" aria-label="별 ${k}개">${"★".repeat(k)}${"☆".repeat(3 - k)}</span> 불 끄기 성공!`;
      $("final-text").textContent = `${history.length}번 눌러 해결 · 최소 ${best}번 · ${formatTime(elapsed())}`
        + (k === 3 ? " · 최소 횟수로 풀었어요!" : "");
    }
  }

  function update() {
    if (solved()) report(root, 'win', history.length);
    renderStats();
    renderBoard();
    renderBits();
    $("status").innerHTML = statusText();
    renderControls();
  }

  function begin(board) {
    start = board.slice();
    rows = board.slice();
    history = [];
    best = minPresses(start);
    showSolution = false;
    hintCell = null;
    solvedAt = null;
    startClock();
    $("badge").textContent = `1인 퍼즐 · ${rows.length}×${rows.length} · ${DIFFICULTY_LABEL[settings.difficulty]}`;
    update();
  }

  function newPuzzle(scroll) {
    editing = false;
    begin(createPuzzle(settings.size, settings.difficulty));
    showScreen("play", scroll);
  }

  function onCell(event) {
    const button = event.target.closest(".lo-cell");
    if (!button || button.disabled) return;
    const r = Number(button.dataset.r);
    const c = Number(button.dataset.c);
    if (editing) {
      rows = toggleCell(rows, r, c);
    } else {
      history.push({ r, c, before: rows });
      rows = pressCell(rows, r, c);
      hintCell = null;
      if (isSolved(rows)) {
        solvedAt = Date.now();
        stopClock();
        showSolution = false;
      }
    }
    update();
  }

  $("start").addEventListener("click", () => {
    settings = { size: Number($("size").value), difficulty: $("difficulty").value };
    newPuzzle(true);
  });
  $("board").addEventListener("click", onCell);
  $("undo").addEventListener("click", () => {
    const last = history.pop();
    if (last) rows = last.before;
    hintCell = null;
    update();
  });
  $("reset").addEventListener("click", () => {
    rows = start.slice();
    history = [];
    hintCell = null;
    solvedAt = null;
    if (!clock) startClock();
    update();
  });
  $("hint").addEventListener("click", () => {
    const s = solve(rows);
    if (!s) return;
    hintCell = pressList(s)[0] ?? null;
    update();
    if (hintCell) $("status").innerHTML = `힌트: <b>${cellLabel(...hintCell)}</b> 칸을 눌러 보세요. (남은 최소 ${minPresses(rows)}번)`;
  });
  $("solution").addEventListener("click", () => {
    showSolution = !showSolution;
    update();
  });
  $("edit").addEventListener("click", () => {
    if (editing) {
      editing = false;
      begin(rows);
    } else {
      editing = true;
      showSolution = false;
      hintCell = null;
      history = [];
      stopClock();
      update();
    }
  });
  $("new").addEventListener("click", () => newPuzzle(false));
  $("next").addEventListener("click", () => newPuzzle(false));
  $("restart").addEventListener("click", () => {
    editing = false;
    showScreen("setup");
  });
  root.querySelector(".game-nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-nav]");
    if (!button) return;
    stopClock();
    if (button.dataset.nav === "setup") showScreen("setup");
    else if (button.dataset.nav === "playground") backToCatalog?.();
    else goHome?.();
  });
  rows = emptyBoard(5);
  start = rows;
  showScreen("setup", false);

  return () => stopClock();
}
