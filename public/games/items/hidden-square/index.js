import { practice, report } from "../../runtime.js";
import { aliveCount, coord, createGame, geoOf, isLegal, lastMove, play, squareCount, squareInfo, threats, undo } from "./engine.js";
import { chooseMove } from "./ai.js";

export const meta = {
  id: "hidden-square",
  category: "arcade",
  type: "games",
  title: "피타고라스 사각형 만들기",
  summary: "격자점 위에 번갈아 돌을 놓아 정사각형의 네 꼭짓점을 먼저 완성하는 게임. 기울어진 정사각형도 인정되니 두 점 사이의 거리와 수직 조건을 끊임없이 살펴야 합니다.",
  mark: "◇",
  hash: "#hidden-square",
  stylesheet: "./games/items/hidden-square/style.css",
  standalone: "./games/items/hidden-square/standalone.html"
};

const AI_DELAY_MS = 480;
const GAP = 60;
const PAD = 44;

export function render() {
  return `
    <section class="hidden-square playground-content-page is-active" aria-labelledby="hiddenSquareTitle">
      <header class="hs-header">
        <div><p class="eyebrow">Strategy Game</p><strong class="hs-brand">MATHVERSE <span>MATH PLAY</span></strong></div>
        <div class="hs-header-actions"><nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">매스버스 놀이터</button><button class="secondary small-button" data-nav="home" type="button">홈</button></nav><span class="hs-badge" data-hs="badge">1 : 1 · 격자점 6×6</span></div>
      </header>

      <div data-screen="setup">
        <section class="hs-intro">
          <p class="eyebrow">Hidden Square · 숨은 정사각형을 찾아라</p>
          <h1 id="hiddenSquareTitle">피타고라스 <span>사각형 만들기</span></h1>
          <p>두 사람이 번갈아 격자점 위에 자기 돌을 하나씩 놓습니다. 내 돌 네 개가 <b>정사각형의 네 꼭짓점</b>이 되면 이깁니다. 반듯한 정사각형뿐 아니라 <b>기울어진 정사각형</b>도 인정되므로, 예를 들어 (0, 0), (2, 1), (1, 3), (−1, 2)처럼 숨어 있는 정사각형까지 찾아내야 합니다. 두 점 사이의 거리와 두 변이 수직인지(기울기의 곱이 −1, 벡터의 내적이 0)를 따져 보세요!</p>
        </section>

        <section class="hs-panel hs-setup">
          <h2>새 게임 준비</h2>
          <div class="hs-fields">
            <label>대결 방식<select data-hs="mode"><option value="ai">컴퓨터와 대결</option><option value="two">2인 대결 · 한 기기</option></select></label>
            <label data-hs="level-field">컴퓨터 수준<select data-hs="level"><option value="normal">보통 · 막고, 두 곳을 동시에 노림</option><option value="easy">쉬움 · 가끔 놓침</option><option value="hard">어려움 · 연속 위협과 양수를 읽음</option></select></label>
            <label>판 크기<select data-hs="size"><option value="5">격자점 5×5 · 정사각형 50개</option><option value="6" selected>격자점 6×6 · 정사각형 105개</option><option value="7">격자점 7×7 · 정사각형 196개</option><option value="8">격자점 8×8 · 정사각형 336개</option></select></label>
            <label data-hs="name-a-label">파랑 플레이어 이름<input data-hs="nameA" maxlength="10" value="나"></label>
            <label data-hs="name-b-field" hidden>빨강 플레이어 이름<input data-hs="nameB" maxlength="10" value="친구"></label>
            <label data-hs="side-field">순서<select data-hs="side"><option value="A">내가 먼저</option><option value="B">컴퓨터가 먼저</option><option value="random">무작위</option></select></label>
          </div>
          <p class="hs-muted" data-hs="mode-help"></p>
          <button class="primary" data-hs="start" type="button">게임 시작 →</button>
        </section>
      </div>

      <section data-screen="play" hidden>
        <div class="hs-score" data-hs="score"></div>
        <div class="hs-layout">
          <section class="hs-panel hs-board-panel">
            <p class="hs-status" data-hs="status" role="status" aria-live="polite"></p>
            <div class="hs-board-wrap"><svg class="hs-board" data-hs="board" role="group" aria-label="격자점 판"></svg></div>
            <p class="hs-hint" data-hs="hint" aria-live="polite"></p>
            <label class="hs-toggle"><input type="checkbox" data-hs="helper"> 도우미: 한 수면 완성되는 자리 표시</label>
            <div class="hs-actions">
              <button class="secondary" data-hs="undo" type="button">한 수 무르기</button>
              <button class="secondary" data-hs="restart" type="button">새 게임 준비</button>
            </div>
            <div class="hs-result" data-hs="final" hidden>
              <h3 data-hs="final-title"></h3>
              <div data-hs="final-text"></div>
              <button class="primary" data-hs="again" type="button">같은 설정으로 다시 하기</button>
            </div>
          </section>
          <aside class="hs-panel hs-side">
            <p class="eyebrow">돌 기록</p>
            <h2>지금까지 놓은 돌</h2>
            <ol class="hs-log" data-hs="log"></ol>
          </aside>
        </div>
      </section>

      <details class="hs-rules">
        <summary>게임 규칙과 수학 원리</summary>
        <ul>
          <li>가로·세로로 같은 간격의 격자점이 찍힌 판에서 시작합니다. 왼쪽 아래 점이 원점 (0, 0)입니다.</li>
          <li>두 사람이 번갈아 <b>빈 격자점</b> 하나에 자기 돌을 놓습니다. 놓은 돌은 옮기거나 없앨 수 없습니다.</li>
          <li>자기 돌 네 개가 <b>정사각형의 네 꼭짓점</b>을 이루면 즉시 이깁니다. 다른 돌이 정사각형 안이나 변 위에 있어도 상관없습니다.</li>
          <li>모든 점이 채워질 때까지 아무도 완성하지 못하면 무승부입니다.</li>
          <li><b>기울어진 정사각형</b>: 한 변을 벡터 (a, b)로 나타내면, 그 변에 수직이고 길이가 같은 이웃 변은 (−b, a)입니다. 내적 a·(−b) + b·a = 0 이므로 두 변은 수직이고, 두 변의 길이는 모두 √(a² + b²)입니다.</li>
          <li><b>기울기로 보기</b>: 기울기가 b/a인 변과 −a/b인 변은 기울기의 곱이 −1이므로 서로 수직입니다.</li>
          <li><b>숨은 정사각형의 수</b>: n×n 격자점에는 정사각형이 n²(n²−1)/12개 숨어 있습니다. 6×6 판이면 105개로, 그중 반듯한 것은 55개뿐입니다.</li>
          <li><b>전략</b>: 한 번에 두 곳 이상을 노리는 ‘양수’를 만들면 상대가 한 곳밖에 막지 못합니다. 컴퓨터 ‘어려움’ 수준은 상대의 양수 자리를 미리 막고, 위협을 연달아 걸어 양수로 이어지는 수순을 찾습니다.</li>
        </ul>
      </details>
    </section>
  `;
}

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const initial = (name) => Array.from(String(name).trim())[0] || "?";
const neg = (v) => (v < 0 ? `−${-v}` : String(v));
const vec = ([x, y]) => `(${neg(x)}, ${neg(y)})`;
const pt = ([x, y]) => `(${x}, ${y})`;

function gcd(a, b) {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
const frac = (num, den) => {
  const g = gcd(num, den);
  let p = num / g;
  let q = den / g;
  if (q < 0) { p = -p; q = -q; }
  return q === 1 ? neg(p) : `${neg(p)}/${q}`;
};

// 완성된 정사각형이 왜 정사각형인지 보여 주는 설명
export function explainSquare(game, s) {
  const info = squareInfo(game, s);
  const [P0, P1, , P3] = info.corners;
  const { u, v } = info;
  const lines = [
    `꼭짓점 ${info.corners.map(pt).join(" → ")}`,
    `변 ${pt(P0)}→${pt(P1)} 의 벡터 ${vec(u)}, 변 ${pt(P0)}→${pt(P3)} 의 벡터 ${vec(v)}`,
    `두 변의 길이: √(${u[0]}² + ${u[1]}²) = √(${v[0] < 0 ? `(${neg(v[0])})` : v[0]}² + ${v[1]}²) = ${info.side}`,
    `내적: ${neg(u[0])}×${v[0] < 0 ? `(${neg(v[0])})` : v[0]} + ${u[1]}×${v[1]} = ${info.dot} → 수직`
  ];
  if (info.tilted) lines.push(`기울기: ${frac(u[1], u[0])} × ${frac(v[1], v[0])} = −1`);
  lines.push(`넓이: ${info.area} (${info.tilted ? "기울어진" : "반듯한"} 정사각형)`);
  return lines;
}

export function mount(root, { backToCatalog, goHome } = {}) {
  const $ = (name) => root.querySelector(`[data-hs="${name}"]`);
  let game = null;
  let level = "normal";
  let settings = null;
  let aiTimer = null;
  let thinking = false;
  let hover = null;

  const name = (p) => esc(game.names[p]);
  const tag = (p) => `<b class="hs-p-${p.toLowerCase()}">${name(p)}</b>`;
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
      ? "한 기기에서 번갈아 돌을 놓습니다. 파랑이 먼저 놓습니다."
      : "컴퓨터와 번갈아 돌을 놓습니다. 나는 파랑, 컴퓨터는 빨강입니다.";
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
    const placed = (p) => game.stones.filter((v) => v === p).length;
    $("score").innerHTML = ["A", "B"].map((p) => `
      <div class="hs-player is-${p.toLowerCase()} ${!game.winner && game.turn === p ? "is-turn" : ""} ${game.winner === p ? "is-winner" : ""}">
        <span class="hs-player-mark">${esc(initial(game.names[p]))}</span>
        <div>
          <div class="hs-player-name">${name(p)}</div>
          <div class="hs-player-count">놓은 돌 <strong>${placed(p)}</strong>개${practice(root) ? `<br>만들 수 있는 정사각형 <strong>${aliveCount(game, p)}</strong>개` : ''}</div>
        </div>
      </div>`).join("") + `<div class="hs-left">이 판에 숨은 정사각형 ${squareCount(game.n)}개 · 빈 점 ${game.stones.filter((v) => !v).length}개</div>`;
  }

  const sx = (x) => PAD + x * GAP;
  const sy = (y) => PAD + (game.n - 1 - y) * GAP;

  function renderBoard() {
    const geo = geoOf(game);
    const n = game.n;
    const size = PAD * 2 + (n - 1) * GAP;
    const last = lastMove(game);
    const humanCanPlay = !game.winner && !aiTurn();
    const helper = practice(root) && $("helper").checked && !game.winner;
    const mine = helper ? threats(game, game.turn) : new Map();
    const theirs = helper ? threats(game, game.turn === "A" ? "B" : "A") : new Map();
    const svg = $("board");
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.dataset.turn = game.turn;
    const parts = [];
    // 격자선과 눈금
    for (let i = 0; i < n; i += 1) {
      parts.push(`<line class="hs-grid" x1="${sx(i)}" y1="${sy(0)}" x2="${sx(i)}" y2="${sy(n - 1)}"/>`);
      parts.push(`<line class="hs-grid" x1="${sx(0)}" y1="${sy(i)}" x2="${sx(n - 1)}" y2="${sy(i)}"/>`);
      parts.push(`<text class="hs-tick" x="${sx(i)}" y="${sy(0) + 30}">${i}</text>`);
      parts.push(`<text class="hs-tick" x="${sx(0) - 28}" y="${sy(i) + 4}">${i}</text>`);
    }
    // 완성된 정사각형
    for (const s of game.winSquares) {
      const sq = geo.squares[s];
      const poly = sq.pts.map((p) => { const [x, y] = geo.xy(p); return `${sx(x)},${sy(y)}`; }).join(" ");
      parts.push(`<polygon class="hs-win is-${game.winner.toLowerCase()}" points="${poly}"/>`);
      const info = squareInfo(game, s);
      for (let k = 0; k < 4; k += 1) {
        const [x1, y1] = info.corners[k];
        const [x2, y2] = info.corners[(k + 1) % 4];
        parts.push(`<text class="hs-side-label" x="${(sx(x1) + sx(x2)) / 2}" y="${(sy(y1) + sy(y2)) / 2 + 5}">${info.side}</text>`);
      }
    }
    // 점과 돌
    for (let p = 0; p < geo.P; p += 1) {
      const [x, y] = geo.xy(p);
      const owner = game.stones[p];
      const legal = humanCanPlay && isLegal(game, p);
      const cls = ["hs-pt", owner ? `is-${owner.toLowerCase()}` : "is-empty", legal ? "is-legal" : "", last && last.pt === p ? "is-last" : "",
        mine.has(p) ? "is-chance" : "", theirs.has(p) ? "is-danger" : "", hover === p ? "is-hover" : ""].join(" ");
      const label = `${pt([x, y])}${owner ? ` · ${game.names[owner]}의 돌` : " · 빈 점"}`;
      parts.push(`<g class="${cls}" data-pt="${p}" ${legal ? 'tabindex="0" role="button"' : 'role="img"'} aria-label="${esc(label)}">
        <circle class="hs-hit" cx="${sx(x)}" cy="${sy(y)}" r="${GAP / 2 - 2}"/>
        <circle class="hs-ring" cx="${sx(x)}" cy="${sy(y)}" r="20"/>
        <circle class="hs-stone" cx="${sx(x)}" cy="${sy(y)}" r="${owner ? 16 : 5}"/>
      </g>`);
    }
    svg.innerHTML = parts.join("");
  }

  function statusText() {
    if (game.winner === "draw") return "모든 점이 채워졌지만 아무도 정사각형을 완성하지 못했습니다. 무승부입니다.";
    if (game.winner) return `${tag(game.winner)}가 정사각형을 완성했습니다!`;
    const who = tag(game.turn);
    if (thinking || aiTurn()) return `${who}가 생각하는 중…`;
    if (!game.moves.length) return `${who}의 첫 돌입니다. 빈 격자점을 누르세요.`;
    return `${who}의 차례입니다.`;
  }

  function renderLog() {
    $("log").innerHTML = game.moves.map((m, i) => `<li><b class="hs-p-${m.player.toLowerCase()}">${esc(game.names[m.player])}</b> <span>${coord(game, m.pt)}</span>${i === game.moves.length - 1 && game.winSquares.length ? " <em>정사각형 완성</em>" : ""}</li>`).join("")
      || '<li class="hs-muted hs-empty">아직 놓은 돌이 없습니다.</li>';
    $("log").scrollTop = $("log").scrollHeight;
  }

  function renderControls() {
    const humanMoves = game.ai ? game.moves.filter((m) => m.player !== game.ai).length : game.moves.length;
    $("undo").disabled = humanMoves === 0 || thinking;
    $("final").hidden = !game.winner;
    if (game.winner) {
      $("final-title").innerHTML = game.winner === "draw" ? "무승부" : `${tag(game.winner)} 승리!`;
      $("final-text").innerHTML = game.winner === "draw"
        ? `<p>총 ${game.moves.length}개의 돌을 놓았습니다.</p>`
        : game.winSquares.map((s) => `<ul class="hs-proof">${explainSquare(game, s).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>`).join("");
    }
  }

  const DEFAULT_HINT = "점에 마우스를 올리면 좌표를 보여 줍니다. 도우미를 켜면 노란 고리(내가 완성할 자리)와 빨간 고리(막아야 할 자리)가 표시됩니다.";

  function renderHint() {
    if (!practice(root)) { $("hint").textContent = ""; return; }
    if (hover === null || !game || game.stones[hover] || game.winner) {
      $("hint").innerHTML = DEFAULT_HINT;
      return;
    }
    const geo = geoOf(game);
    const foe = game.turn === "A" ? "B" : "A";
    const alive = geo.pointSquares[hover].filter((s) => geo.squares[s].pts.every((q) => game.stones[q] !== foe)).length;
    $("hint").innerHTML = `점 <b>${coord(game, hover)}</b> · 이 점을 꼭짓점으로 하는 정사각형 ${geo.pointSquares[hover].length}개 중 아직 ${tag(game.turn)}가 만들 수 있는 것 <b>${alive}</b>개`;
  }

  function update() {
    if (game.winner) report(root, game.winner === 'draw' ? 'draw' : game.winner === 'A' ? 'win' : 'loss', game.moves.length);
    renderScore();
    renderBoard();
    renderHint();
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
    hover = null;
    game = createGame({ n: settings.size, names: settings.names, ai: settings.ai, first: settings.first });
    $("badge").textContent = `1 : 1 · 격자점 ${settings.size}×${settings.size}`;
    showScreen("play", !reuse);
    update();
  }

  function tryPlay(target) {
    const g = target.closest?.(".hs-pt");
    if (!g || !g.classList.contains("is-legal") || aiTurn()) return;
    const before = game;
    game = play(game, Number(g.dataset.pt));
    if (game !== before) {
      hover = null;
      update();
    }
  }

  function setHover(p) {
    if (hover === p) return;
    hover = p;
    root.querySelectorAll(".hs-pt.is-hover").forEach((el) => el.classList.remove("is-hover"));
    if (p !== null) root.querySelector(`.hs-pt[data-pt="${p}"]`)?.classList.add("is-hover");
    renderHint();
  }

  $("mode").addEventListener("change", syncSetup);
  syncSetup();
  $("start").addEventListener("click", () => startGame(false));
  $("again").addEventListener("click", () => startGame(true));
  $("helper").addEventListener("change", () => game && renderBoard());
  const board = $("board");
  board.addEventListener("click", (event) => tryPlay(event.target));
  board.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    tryPlay(event.target);
  });
  const hoverFrom = (event) => {
    const g = event.target.closest?.(".hs-pt");
    setHover(g ? Number(g.dataset.pt) : null);
  };
  board.addEventListener("mouseover", hoverFrom);
  board.addEventListener("focusin", hoverFrom);
  board.addEventListener("mouseleave", () => setHover(null));
  board.addEventListener("focusout", () => setHover(null));
  $("undo").addEventListener("click", () => {
    stopAi();
    // 컴퓨터 대결에서는 내가 마지막으로 놓은 돌까지(그 뒤 컴퓨터의 돌 포함) 되돌린다.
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
