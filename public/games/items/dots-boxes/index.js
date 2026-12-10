import { practice, report } from "../../runtime.js";
import { createGame, edgeLabel, geoOf, isLegal, lastMove, play, previewEdge, scores, sidesDrawn, undo } from "./engine.js";
import { chooseMove } from "./ai.js";

export const meta = {
  id: "dots-boxes",
  category: "arcade",
  type: "games",
  title: "도트 앤 박스",
  summary: "점과 점을 번갈아 이어 네모 상자를 완성하는 전략 게임. 네 번째 변을 그으면 상자를 차지하고 한 번 더 긋습니다.",
  mark: "⊡",
  hash: "#dots-boxes",
  stylesheet: "./games/items/dots-boxes/style.css",
  standalone: "./games/items/dots-boxes/standalone.html"
};

const AI_DELAY_MS = 420;

export function render() {
  return `
    <section class="dots-boxes playground-content-page is-active" aria-labelledby="dotsBoxesTitle">
      <header class="db-header">
        <div><p class="eyebrow">Strategy Game</p><strong class="db-brand">MATHVERSE <span>MATH PLAY</span></strong></div>
        <div class="db-header-actions"><nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">매스버스 놀이터</button><button class="secondary small-button" data-nav="home" type="button">홈</button></nav><span class="db-badge" data-db="badge">1 : 1 · 상자 4×4</span></div>
      </header>

      <div data-screen="setup">
        <section class="db-intro">
          <p class="eyebrow">점을 잇고 상자를 차지하라</p>
          <h1 id="dotsBoxesTitle">도트 앤 <span>박스</span></h1>
          <p>두 사람이 번갈아 이웃한 두 점을 가로 또는 세로 선으로 잇습니다. 상자의 네 번째 변을 그으면 그 상자를 차지하고 선을 한 번 더 그을 수 있습니다. 모든 선이 그어졌을 때 상자가 더 많은 쪽이 이깁니다. 섣불리 세 번째 변을 그으면 상대에게 상자를 내주게 되니 조심하세요!</p>
        </section>

        <section class="db-panel db-setup">
          <h2>새 게임 준비</h2>
          <div class="db-fields">
            <label>대결 방식<select data-db="mode"><option value="ai">컴퓨터와 대결</option><option value="two">2인 대결 · 한 기기</option></select></label>
            <label data-db="level-field">컴퓨터 수준<select data-db="level"><option value="normal">보통 · 상자를 내주지 않으려 함</option><option value="easy">쉬움 · 거의 무작위</option><option value="hard">어려움 · 사슬과 주도권을 계산</option></select></label>
            <label>판 크기<select data-db="size"><option value="3">상자 3×3 · 점 4×4</option><option value="4" selected>상자 4×4 · 점 5×5</option><option value="5">상자 5×5 · 점 6×6</option><option value="6">상자 6×6 · 점 7×7</option></select></label>
            <label data-db="name-a-label">파랑 플레이어 이름<input data-db="nameA" maxlength="10" value="나"></label>
            <label data-db="name-b-field" hidden>빨강 플레이어 이름<input data-db="nameB" maxlength="10" value="친구"></label>
            <label data-db="side-field">순서<select data-db="side"><option value="A">내가 먼저</option><option value="B">컴퓨터가 먼저</option><option value="random">무작위</option></select></label>
          </div>
          <p class="db-muted" data-db="mode-help"></p>
          <button class="primary" data-db="start" type="button">게임 시작 →</button>
        </section>
      </div>

      <section data-screen="play" hidden>
        <div class="db-score" data-db="score"></div>
        <div class="db-layout">
          <section class="db-panel db-board-panel">
            <p class="db-status" data-db="status" role="status" aria-live="polite"></p>
            <div class="db-board" data-db="board" role="group" aria-label="도트 앤 박스 판"></div>
            <p class="db-hint" data-db="hint" aria-live="polite"></p>
            <div class="db-actions">
              <button class="secondary" data-db="undo" type="button">한 수 무르기</button>
              <button class="secondary" data-db="restart" type="button">새 게임 준비</button>
            </div>
            <div class="db-result" data-db="final" hidden>
              <h3 data-db="final-title"></h3>
              <p data-db="final-text"></p>
              <button class="primary" data-db="again" type="button">같은 설정으로 다시 하기</button>
            </div>
          </section>
          <aside class="db-panel db-side">
            <p class="eyebrow">선 기록</p>
            <h2>지금까지 그은 선</h2>
            <ol class="db-log" data-db="log"></ol>
          </aside>
        </div>
      </section>

      <details class="db-rules">
        <summary>게임 규칙과 전략</summary>
        <ul>
          <li>점이 가로·세로로 같은 간격으로 찍힌 판에서 시작합니다. 예를 들어 점 5×5 판에는 상자 4×4개가 생깁니다.</li>
          <li>두 사람이 번갈아 <b>이웃한 두 점</b>을 잇는 가로 또는 세로 선을 하나씩 긋습니다. 이미 그은 선은 다시 그을 수 없습니다.</li>
          <li>상자의 <b>네 번째 변</b>을 그어 네모를 완성하면 그 상자를 차지하고, <b>선을 한 번 더</b> 긋습니다. 한 선으로 상자 두 개를 동시에 완성할 수도 있습니다.</li>
          <li>모든 선이 그어지면 차지한 상자가 더 많은 쪽이 이깁니다. 상자 수가 같으면 무승부입니다.</li>
          <li><b>전략 ①</b> 세 번째 변을 긋는 선은 상대에게 상자를 내주는 선입니다. 판 위에 노란 점선으로 표시되는 상자는 지금 바로 완성할 수 있는 상자입니다.</li>
          <li><b>전략 ②</b> 게임 후반에는 상자들이 길게 이어진 <b>사슬</b>이 생깁니다. 사슬을 받은 쪽은 마지막 두 상자를 일부러 남기고 다른 선을 그어(더블 딜) 상대가 다음 사슬을 열게 만들 수 있습니다. 컴퓨터 ‘어려움’ 수준은 이 전략과, 안전한 선이 몇 개 남았는지(짝수·홀수)를 끝까지 읽는 계산을 씁니다.</li>
        </ul>
      </details>
    </section>
  `;
}

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const initial = (name) => Array.from(String(name).trim())[0] || "?";

export function mount(root, { backToCatalog, goHome } = {}) {
  const $ = (name) => root.querySelector(`[data-db="${name}"]`);
  let game = null;
  let level = "normal";
  let settings = null;
  let aiTimer = null;
  let thinking = false;

  const name = (p) => esc(game.names[p]);
  const tag = (p) => `<b class="db-p-${p.toLowerCase()}">${name(p)}</b>`;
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
    $("name-b-field").hidden = !two;
    $("name-a-label").firstChild.textContent = two ? "파랑 플레이어 이름" : "내 이름";
    $("mode-help").textContent = two
      ? "한 기기에서 번갈아 선을 긋습니다. 파랑이 먼저 긋습니다."
      : "컴퓨터와 번갈아 선을 긋습니다. 나는 파랑, 컴퓨터는 빨강입니다.";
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
      if (move !== null) game = play(game, move);
      update();
    }, AI_DELAY_MS);
  }

  function renderScore() {
    const s = scores(game);
    $("score").innerHTML = ["A", "B"].map((p) => `
      <div class="db-player is-${p.toLowerCase()} ${!game.winner && game.turn === p ? "is-turn" : ""} ${game.winner === p ? "is-winner" : ""}">
        <span class="db-player-mark">${esc(initial(game.names[p]))}</span>
        <div>
          <div class="db-player-name">${name(p)}</div>
          <div class="db-player-count">차지한 상자 <strong>${s[p]}</strong>개</div>
        </div>
      </div>`).join("") + `<div class="db-left">남은 상자 ${s.left}개 · 남은 선 ${game.lines.filter((v) => !v).length}개</div>`;
  }

  function renderBoard() {
    const geo = geoOf(game);
    const last = lastMove(game);
    const lastBoxes = new Set(last ? last.boxes : []);
    const humanCanPlay = !game.winner && !aiTurn();
    const board = $("board");
    board.dataset.turn = game.turn;
    board.style.setProperty("--db-rows", game.rows);
    board.style.setProperty("--db-cols", game.cols);
    const parts = [];
    for (let gr = 0; gr <= 2 * game.rows; gr += 1) {
      for (let gc = 0; gc <= 2 * game.cols; gc += 1) {
        const r = gr >> 1;
        const c = gc >> 1;
        if (gr % 2 === 0 && gc % 2 === 0) {
          parts.push('<span class="db-dot" aria-hidden="true"></span>');
        } else if (gr % 2 === 1 && gc % 2 === 1) {
          const b = r * game.cols + c;
          const owner = game.boxes[b];
          const ready = !owner && sidesDrawn(game, b) === 3;
          parts.push(`<div class="db-box ${owner ? `is-${owner.toLowerCase()}` : ""} ${ready ? "is-ready" : ""} ${lastBoxes.has(b) ? "is-new" : ""}" data-box="${b}">${owner ? `<span>${esc(initial(game.names[owner]))}</span>` : ""}</div>`);
        } else {
          const edge = gr % 2 === 0 ? geo.hEdge(r, c) : geo.vEdge(r, c);
          const dir = gr % 2 === 0 ? "h" : "v";
          const owner = game.lines[edge];
          const legal = humanCanPlay && isLegal(game, edge);
          const isLast = last && last.edge === edge;
          const label = `${dir === "h" ? "가로" : "세로"}선 ${edgeLabel(game, edge)}${owner ? ` · ${game.names[owner]}` : ""}`;
          parts.push(`<button type="button" class="db-edge is-${dir} ${owner ? `is-drawn is-${owner.toLowerCase()}` : ""} ${isLast ? "is-last" : ""}" data-edge="${edge}" ${legal ? "" : "disabled"} aria-label="${esc(label)}"></button>`);
        }
      }
    }
    board.innerHTML = parts.join("");
  }

  function statusText() {
    if (game.winner === "draw") return "모든 선을 그었습니다. 상자 수가 같아 무승부입니다.";
    if (game.winner) return `${tag(game.winner)}의 승리!`;
    const who = tag(game.turn);
    if (thinking || aiTurn()) return `${who}가 생각하는 중…`;
    const last = lastMove(game);
    if (last && last.player === game.turn && last.boxes.length) return `${who}가 상자를 완성했습니다! <b>한 번 더</b> 선을 그으세요.`;
    if (!game.moves.length) return `${who}의 첫 선입니다. 이웃한 두 점 사이를 누르세요.`;
    return `${who}의 차례입니다.`;
  }

  function renderLog() {
    $("log").innerHTML = game.moves.map((m) => `<li><b class="db-p-${m.player.toLowerCase()}">${esc(game.names[m.player])}</b> <span>${edgeLabel(game, m.edge)}</span>${m.boxes.length ? ` <em>상자 +${m.boxes.length}</em>` : ""}</li>`).join("")
      || '<li class="db-muted db-empty">아직 그은 선이 없습니다.</li>';
    $("log").scrollTop = $("log").scrollHeight;
  }

  function renderControls() {
    const humanMoves = game.ai ? game.moves.filter((m) => m.player !== game.ai).length : game.moves.length;
    $("undo").disabled = humanMoves === 0 || thinking;
    $("final").hidden = !game.winner;
    if (game.winner) {
      const s = scores(game);
      $("final-title").innerHTML = game.winner === "draw" ? "무승부" : `${tag(game.winner)} 승리!`;
      $("final-text").textContent = `${game.names.A} ${s.A}개 : ${game.names.B} ${s.B}개 · 총 ${game.moves.length}선`;
    }
  }

  const DEFAULT_HINT = "선에 마우스를 올리면 그 선을 그었을 때 상자를 얻는지, 상대에게 내주는지 알려 줍니다.";

  function clearPreview() {
    root.querySelectorAll(".db-box.is-danger, .db-box.is-gain").forEach((el) => el.classList.remove("is-danger", "is-gain"));
    $("hint").innerHTML = DEFAULT_HINT;
  }

  function preview(event) {
    if (!practice(root)) return;
    const button = event.target.closest(".db-edge");
    clearPreview();
    if (!button || button.disabled) return;
    const edge = Number(button.dataset.edge);
    const { completes, gives } = previewEdge(game, edge);
    completes.forEach((b) => root.querySelector(`[data-box="${b}"]`).classList.add("is-gain"));
    gives.forEach((b) => root.querySelector(`[data-box="${b}"]`).classList.add("is-danger"));
    const here = `이 선(<b>${edgeLabel(game, edge)}</b>)`;
    if (completes.length) {
      $("hint").innerHTML = `${here}을 그으면 상자 <b>${completes.length}개</b>를 완성하고 한 번 더 긋습니다.${gives.length ? " (다른 쪽 상자는 세 변이 됩니다)" : ""}`;
    } else if (gives.length) {
      $("hint").innerHTML = `${here}을 그으면 상자가 세 변이 되어 <b>상대가 가져갈 수 있습니다.</b>`;
    } else {
      $("hint").innerHTML = `${here}은 상자를 내주지 않는 안전한 선입니다.`;
    }
  }

  function update() {
    if (game.winner) report(root, game.winner === 'draw' ? 'draw' : game.winner === 'A' ? 'win' : 'loss', scores(game).A);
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
      const size = Number($("size").value);
      const nameA = $("nameA").value.trim();
      if (mode === "two") {
        settings = { mode, size, level: "normal", names: { A: nameA || "파랑", B: $("nameB").value.trim() || "빨강" }, ai: null, first: "A" };
      } else {
        let side = $("side").value;
        if (side === "random") side = Math.random() < 0.5 ? "A" : "B";
        settings = { mode, size, level: $("level").value, names: { A: nameA || "나", B: "컴퓨터" }, ai: "B", first: side };
      }
    }
    level = settings.level;
    game = createGame({ rows: settings.size, cols: settings.size, names: settings.names, ai: settings.ai, first: settings.first });
    $("badge").textContent = `1 : 1 · 상자 ${settings.size}×${settings.size}`;
    showScreen("play", !reuse);
    update();
  }

  $("mode").addEventListener("change", syncSetup);
  syncSetup();
  $("start").addEventListener("click", () => startGame(false));
  $("again").addEventListener("click", () => startGame(true));
  $("board").addEventListener("click", (event) => {
    const button = event.target.closest(".db-edge");
    if (!button || button.disabled || aiTurn()) return;
    const before = game;
    game = play(game, Number(button.dataset.edge));
    if (game !== before) update();
  });
  $("board").addEventListener("mouseover", preview);
  $("board").addEventListener("focusin", preview);
  $("board").addEventListener("mouseleave", clearPreview);
  $("board").addEventListener("focusout", clearPreview);
  $("undo").addEventListener("click", () => {
    stopAi();
    // 컴퓨터 대결에서는 내가 마지막으로 그은 선까지(그 뒤 컴퓨터의 선 포함) 되돌린다.
    let count = 1;
    if (game.ai) {
      const lastHuman = game.moves.map((m) => m.player).lastIndexOf(game.ai === "A" ? "B" : "A");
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
