import { practice, report } from "../../runtime.js";
import { POSITION_LABEL, boardCounts, createGame, findLine, isLegal, lastMove, play, sendTarget, undo } from "./engine.js";
import { chooseMove } from "./ai.js";

export const meta = {
  id: "ultimate-ttt",
  category: "arcade",
  type: "games",
  title: "얼티밋 틱택토",
  summary: "3×3 큰 판 안의 작은 틱택토 판 9개. 내가 둔 칸의 위치가 상대가 둘 판을 정하는 전략 게임입니다.",
  mark: "#",
  hash: "#ultimate-ttt",
  stylesheet: "./games/items/ultimate-ttt/style.css",
  standalone: "./games/items/ultimate-ttt/standalone.html"
};

const AI_DELAY_MS = 450;

export function render() {
  return `
    <section class="ultimate-ttt playground-content-page is-active" aria-labelledby="ultimateTttTitle">
      <header class="ut-header">
        <div><p class="eyebrow">Strategy Game</p><strong class="ut-brand">MATHVERSE <span>MATH PLAY</span></strong></div>
        <div class="ut-header-actions"><nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">매스버스 놀이터</button><button class="secondary small-button" data-nav="home" type="button">홈</button></nav><span class="ut-badge">1 : 1 · 큰 판 3×3</span></div>
      </header>

      <div data-screen="setup">
        <section class="ut-intro">
          <p class="eyebrow">틱택토 안의 틱택토</p>
          <h1 id="ultimateTttTitle">얼티밋 <span>틱택토</span></h1>
          <p>작은 판에서 이겨 큰 판의 칸을 차지하고, 큰 판에서 세 칸을 한 줄로 먼저 이으면 승리합니다. 내가 둔 칸의 위치가 곧 상대가 둘 작은 판이 되므로, 한 수 한 수가 상대의 다음 수를 정합니다.</p>
        </section>

        <section class="ut-panel ut-setup">
          <h2>새 게임 준비</h2>
          <div class="ut-fields">
            <label>대결 방식<select data-ut="mode"><option value="ai">컴퓨터와 대결</option><option value="two">2인 대결 · 한 기기</option></select></label>
            <label data-ut="level-field">컴퓨터 수준<select data-ut="level"><option value="normal">보통 · 한 수 앞을 계산</option><option value="easy">쉬움 · 무작위</option><option value="hard">어려움 · 몬테카를로 탐색</option></select></label>
            <label data-ut="name-x-label">X 플레이어 이름<input data-ut="nameX" maxlength="10" value="나"></label>
            <label data-ut="name-o-field" hidden>O 플레이어 이름<input data-ut="nameO" maxlength="10" value="친구"></label>
            <label data-ut="side-field">내 표시<select data-ut="side"><option value="X">X · 먼저 둡니다</option><option value="O">O · 나중에 둡니다</option><option value="random">무작위</option></select></label>
          </div>
          <p class="ut-muted" data-ut="mode-help"></p>
          <button class="primary" data-ut="start" type="button">게임 시작 →</button>
        </section>
      </div>

      <section data-screen="play" hidden>
        <div class="ut-score" data-ut="score"></div>
        <div class="ut-layout">
          <section class="ut-panel ut-board-panel">
            <p class="ut-status" data-ut="status" role="status" aria-live="polite"></p>
            <div class="ut-big" data-ut="board" role="grid" aria-label="얼티밋 틱택토 판"></div>
            <p class="ut-hint" data-ut="hint" aria-live="polite"></p>
            <div class="ut-actions">
              <button class="secondary" data-ut="undo" type="button">한 수 무르기</button>
              <button class="secondary" data-ut="restart" type="button">새 게임 준비</button>
            </div>
            <div class="ut-result" data-ut="final" hidden>
              <h3 data-ut="final-title"></h3>
              <p data-ut="final-text"></p>
              <button class="primary" data-ut="again" type="button">같은 설정으로 다시 하기</button>
            </div>
          </section>
          <aside class="ut-panel ut-side">
            <p class="eyebrow">수 기록</p>
            <h2>지금까지 둔 수</h2>
            <ol class="ut-log" data-ut="log"></ol>
          </aside>
        </div>
      </section>

      <details class="ut-rules">
        <summary>게임 규칙</summary>
        <ul>
          <li>3×3 큰 판 안에 3×3 작은 틱택토 판 9개가 있습니다. <b class="ut-x">X</b>가 먼저, <b class="ut-o">O</b>가 나중에 번갈아 둡니다.</li>
          <li>첫 수는 아무 작은 판의 아무 칸에나 둘 수 있습니다.</li>
          <li>그다음부터는 <b>직전 상대가 작은 판 안에서 둔 칸의 위치</b>와 같은 위치의 작은 판에 두어야 합니다. 예를 들어 상대가 어떤 작은 판의 ‘오른쪽 위’ 칸에 두었다면, 나는 큰 판의 ‘오른쪽 위’ 작은 판에 둡니다.</li>
          <li>가야 할 작은 판이 이미 승부가 났거나 빈칸이 없으면, 승부가 나지 않은 아무 작은 판의 빈칸에나 둘 수 있습니다.</li>
          <li>작은 판에서 자기 표시 3개를 가로·세로·대각선으로 이으면 그 작은 판을 차지합니다. 차지한 판에는 더 이상 둘 수 없습니다. 칸이 다 찼는데 아무도 잇지 못하면 그 판은 무승부로 누구의 것도 아닙니다.</li>
          <li>차지한 작은 판 3개를 큰 판에서 가로·세로·대각선으로 이으면 최종 승리합니다. 모든 작은 판의 승부가 났는데 아무도 잇지 못하면 무승부입니다.</li>
          <li>컴퓨터 ‘어려움’ 수준은 몬테카를로 트리 탐색(MCTS)을 씁니다. 가능한 수마다 끝까지 무작위로 두어 보는 시뮬레이션을 수만 번 반복하고, 이긴 비율이 높으면서 충분히 탐색한 수를 고릅니다.</li>
        </ul>
      </details>
    </section>
  `;
}

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const markHtml = (mark) => `<b class="ut-${mark.toLowerCase()}">${mark}</b>`;

export function mount(root, { backToCatalog, goHome } = {}) {
  const $ = (name) => root.querySelector(`[data-ut="${name}"]`);
  let game = null;
  let level = "normal";
  let settings = null;
  let aiTimer = null;
  let thinking = false;

  const name = (mark) => esc(game.names[mark]);
  const aiTurn = () => game && game.ai === game.turn && !game.winner;

  function showScreen(screen, scroll = true) {
    root.querySelectorAll("[data-screen]").forEach((el) => { el.hidden = el.dataset.screen !== screen; });
    root.querySelector('[data-nav="setup"]').hidden = screen === "setup";
    if (scroll) root.scrollIntoView({ block: "start" });
  }

  function syncSetup() {
    const two = $("mode").value === "two";
    $("level-field").hidden = two;
    $("side-field").hidden = two;
    $("name-o-field").hidden = !two;
    $("name-x-label").firstChild.textContent = two ? "X 플레이어 이름" : "내 이름";
    $("mode-help").textContent = two
      ? "한 기기에서 번갈아 둡니다. X가 먼저 둡니다."
      : "컴퓨터와 번갈아 둡니다. 어려움 수준은 한 수에 약 1초 동안 시뮬레이션을 반복합니다.";
  }

  function stopAi() {
    clearTimeout(aiTimer);
    thinking = false;
  }

  function scheduleAi() {
    stopAi();
    if (!aiTurn()) return;
    thinking = true;
    aiTimer = setTimeout(() => {
      const move = chooseMove(game, level);
      thinking = false;
      if (move) game = play(game, move[0], move[1]);
      update();
    }, AI_DELAY_MS);
  }

  function renderScore() {
    const counts = boardCounts(game);
    $("score").innerHTML = ["X", "O"].map((mark) => `
      <div class="ut-player is-${mark.toLowerCase()} ${!game.winner && game.turn === mark ? "is-turn" : ""} ${game.winner === mark ? "is-winner" : ""}">
        <span class="ut-player-mark">${mark}</span>
        <div>
          <div class="ut-player-name">${name(mark)}</div>
          <div class="ut-player-count">차지한 작은 판 <strong>${counts[mark]}</strong>개</div>
        </div>
      </div>`).join("") + `<div class="ut-draws">무승부 판 ${counts.draw}개</div>`;
  }

  function renderBoard() {
    const last = lastMove(game);
    const bigLine = game.winner && game.winner !== "draw" ? findLine(game.boards) : null;
    const humanCanPlay = !game.winner && !aiTurn();
    $("board").dataset.turn = game.turn;
    $("board").innerHTML = game.cells.map((cells, b) => {
      const owner = game.boards[b];
      const playable = !game.winner && owner === null && (game.active === null || game.active === b);
      const line = owner === "X" || owner === "O" ? findLine(cells) : null;
      const classes = ["ut-small", playable ? "is-playable" : "", owner ? `is-decided is-${owner.toLowerCase()}` : "", bigLine?.includes(b) ? "is-big-line" : ""].join(" ");
      const buttons = cells.map((v, c) => {
        const legal = humanCanPlay && isLegal(game, b, c);
        const isLast = last && last.b === b && last.c === c;
        const label = `${POSITION_LABEL[b]} 판 ${POSITION_LABEL[c]} 칸${v ? ` · ${v}` : ""}`;
        return `<button type="button" class="ut-cell ${v ? `is-${v.toLowerCase()}` : ""} ${isLast ? "is-last" : ""} ${line?.includes(c) ? "is-line" : ""}" data-b="${b}" data-c="${c}" ${legal ? "" : "disabled"} aria-label="${label}">${v || ""}</button>`;
      }).join("");
      const stamp = owner === "X" || owner === "O" ? `<span class="ut-stamp" aria-hidden="true">${owner}</span>` : owner === "draw" ? '<span class="ut-stamp is-draw" aria-hidden="true">무</span>' : "";
      return `<div class="${classes}" data-board="${b}" role="group" aria-label="${POSITION_LABEL[b]} 작은 판${owner ? (owner === "draw" ? " · 무승부" : ` · ${owner} 차지`) : ""}">${buttons}${stamp}</div>`;
    }).join("");
  }

  function statusText() {
    if (game.winner === "draw") return "모든 작은 판의 승부가 났지만 아무도 세 칸을 잇지 못했습니다.";
    if (game.winner) return `${markHtml(game.winner)} ${name(game.winner)}의 승리!`;
    const who = `${markHtml(game.turn)} ${name(game.turn)}`;
    if (thinking || aiTurn()) return `${who}가 생각하는 중…`;
    if (!game.moves.length) return `${who}의 첫 수입니다. 아무 칸에나 둘 수 있습니다.`;
    const last = lastMove(game);
    if (game.active === null) {
      const reason = game.boards[last.c] !== null ? `가야 할 ${POSITION_LABEL[last.c]} 판은 이미 승부가 났으므로` : "";
      return `${who}의 차례 · ${reason} <b>아무 작은 판</b>에나 둘 수 있습니다.`;
    }
    return `${who}의 차례 · 상대가 ${POSITION_LABEL[last.c]} 칸에 두었으므로 <b>${POSITION_LABEL[game.active]} 판</b>에 두어야 합니다.`;
  }

  function renderLog() {
    $("log").innerHTML = game.moves.map((m, i) => `<li>${markHtml(m.mark)} <span>${POSITION_LABEL[m.b]} 판 · ${POSITION_LABEL[m.c]} 칸</span></li>`).join("")
      || '<li class="ut-muted ut-empty">아직 둔 수가 없습니다.</li>';
    $("log").scrollTop = $("log").scrollHeight;
  }

  function renderControls() {
    const humanMoves = game.ai ? game.moves.filter((m) => m.mark !== game.ai).length : game.moves.length;
    $("undo").disabled = humanMoves === 0 || thinking;
    $("final").hidden = !game.winner;
    if (game.winner) {
      const counts = boardCounts(game);
      $("final-title").innerHTML = game.winner === "draw" ? "무승부" : `${markHtml(game.winner)} ${name(game.winner)} 승리!`;
      $("final-text").textContent = `차지한 작은 판 X ${counts.X}개 · O ${counts.O}개 · 무승부 ${counts.draw}개 · 총 ${game.moves.length}수`;
    }
  }

  function update() {
    if (game.winner) report(root, game.winner === 'draw' ? 'draw' : game.winner === (game.ai ? (game.ai === 'X' ? 'O' : 'X') : 'X') ? 'win' : 'loss', game.moves.length);
    renderScore();
    renderBoard();
    clearPreview();
    $("status").innerHTML = statusText();
    renderLog();
    renderControls();
    if (!thinking) scheduleAi();
  }

  function startGame(reuse = false) {
    stopAi();
    if (!reuse) {
      const mode = $("mode").value;
      const nameX = $("nameX").value.trim();
      if (mode === "two") {
        settings = { mode, level: "normal", names: { X: nameX || "X 플레이어", O: $("nameO").value.trim() || "O 플레이어" }, ai: null };
      } else {
        let side = $("side").value;
        if (side === "random") side = Math.random() < 0.5 ? "X" : "O";
        const ai = side === "X" ? "O" : "X";
        settings = { mode, level: $("level").value, names: { [side]: nameX || "나", [ai]: "컴퓨터" }, ai };
      }
    }
    level = settings.level;
    game = createGame({ mode: settings.mode, names: settings.names, ai: settings.ai });
    showScreen("play", !reuse);
    update();
  }

  const DEFAULT_HINT = "칸에 마우스를 올리면, 그 칸에 둘 때 <b>상대가 다음에 두어야 할 작은 판</b>이 점선으로 표시됩니다.";

  function clearPreview() {
    root.querySelectorAll(".ut-small.is-target").forEach((el) => el.classList.remove("is-target"));
    $("board").classList.remove("is-free-target");
    $("hint").innerHTML = DEFAULT_HINT;
  }

  function preview(event) {
    if (!practice(root)) return;
    const cell = event.target.closest(".ut-cell");
    clearPreview();
    if (!cell || cell.disabled) return;
    const target = sendTarget(game, Number(cell.dataset.b), Number(cell.dataset.c));
    const b = Number(cell.dataset.b);
    const c = Number(cell.dataset.c);
    const here = `${POSITION_LABEL[b]} 판의 ${POSITION_LABEL[c]} 칸`;
    if (target === null) {
      $("board").classList.add("is-free-target");
      $("hint").innerHTML = `${here}에 두면 → 상대는 <b>아무 작은 판</b>에나 둘 수 있습니다.`;
    } else {
      root.querySelector(`[data-board="${target}"]`).classList.add("is-target");
      $("hint").innerHTML = `${here}에 두면 → 상대는 <b>${POSITION_LABEL[target]} 판</b>(점선)에 두어야 합니다.`;
    }
  }

  $("mode").addEventListener("change", syncSetup);
  syncSetup();
  $("start").addEventListener("click", () => startGame(false));
  $("again").addEventListener("click", () => startGame(true));
  $("board").addEventListener("click", (event) => {
    const cell = event.target.closest(".ut-cell");
    if (!cell || cell.disabled || aiTurn()) return;
    const before = game;
    game = play(game, Number(cell.dataset.b), Number(cell.dataset.c));
    if (game !== before) update();
  });
  $("board").addEventListener("mouseover", preview);
  $("board").addEventListener("focusin", preview);
  $("board").addEventListener("mouseleave", clearPreview);
  $("board").addEventListener("focusout", clearPreview);
  $("undo").addEventListener("click", () => {
    stopAi();
    // 컴퓨터 대결에서는 내 마지막 수까지(컴퓨터의 응수 포함) 되돌린다.
    let count = 1;
    if (game.ai) {
      const lastHuman = game.moves.map((m) => m.mark).lastIndexOf(game.ai === "X" ? "O" : "X");
      count = game.moves.length - lastHuman;
    }
    game = undo(game, count);
    update();
  });
  $("restart").addEventListener("click", () => {
    stopAi();
    showScreen("setup");
  });
  root.querySelector(".game-nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-nav]");
    if (!button) return;
    stopAi();
    if (button.dataset.nav === "setup") showScreen("setup");
    else if (button.dataset.nav === "playground") backToCatalog?.();
    else goHome?.();
  });
  showScreen("setup", false);

  return () => clearTimeout(aiTimer);
}
