import { practice, report } from "../../runtime.js";
import { COLUMNS, HEIGHTS, MAX_HEIGHT, GOAL, SUM_CHANCE, applyOption, bustChance, choose, claimedCount, createGame, isComputer, pass, posOf, roll, runnerCols, stop, toppedCols } from "./engine.js";
import { chooseOption, shouldStop } from "./ai.js";

export const meta = {
  id: "cant-stop",
  category: "arcade",
  type: "games",
  title: "캔트 스탑",
  summary: "주사위 4개를 두 쌍으로 묶어 2~12번 등반로를 오르는 운 시험 게임. 더 굴릴까, 멈출까? 정상 3곳을 먼저 차지하면 승리합니다.",
  mark: "⚂",
  hash: "#cant-stop",
  stylesheet: "./games/items/cant-stop/style.css",
  standalone: "./games/items/cant-stop/standalone.html"
};

const AI_DELAY_MS = 700;
const AI_BUST_DELAY_MS = 1500;
const COLORS = ["a", "b", "c", "d"];
const DEFAULT_NAMES = ["나", "컴퓨터", "컴퓨터 2", "컴퓨터 3"];
const TYPE_LABEL = { human: "사람", easy: "컴퓨터 · 쉬움", normal: "컴퓨터 · 보통", hard: "컴퓨터 · 어려움" };
// 주사위 눈 위치(3×3 칸 번호 0~8)
const PIPS = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const dieFace = (d) => Array.from({ length: 9 }, (_, k) => `<i class="${PIPS[d].includes(k) ? "is-pip" : ""}"></i>`).join("");

export function render() {
  const slot = (i) => `
    <div class="cs-slot is-${COLORS[i]}" data-cs-slot="${i}">
      <span class="cs-slot-mark"></span>
      <input data-cs="name${i}" maxlength="10" value="${DEFAULT_NAMES[i]}" aria-label="${i + 1}번 플레이어 이름">
      <select data-cs="type${i}" aria-label="${i + 1}번 플레이어 종류">
        <option value="human" ${i === 0 ? "selected" : ""}>사람</option>
        <option value="easy">컴퓨터 · 쉬움</option>
        <option value="normal" ${i > 0 ? "selected" : ""}>컴퓨터 · 보통</option>
        <option value="hard">컴퓨터 · 어려움</option>
      </select>
    </div>`;
  return `
    <section class="cant-stop playground-content-page is-active" aria-labelledby="cantStopTitle">
      <header class="cs-header">
        <div><p class="eyebrow">Push Your Luck</p><strong class="cs-brand">MATHVERSE <span>MATH PLAY</span></strong></div>
        <div class="cs-header-actions"><nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">매스버스 놀이터</button><button class="secondary small-button" data-nav="home" type="button">홈</button></nav><span class="cs-badge" data-cs="badge">2인 · 정상 3곳</span></div>
      </header>

      <div data-screen="setup">
        <section class="cs-intro">
          <p class="eyebrow">멈출 것인가, 계속 굴릴 것인가</p>
          <h1 id="cantStopTitle">캔트 <span>스탑</span></h1>
          <p>주사위 4개를 굴려 두 개씩 짝지은 합으로 2~12번 등반로를 오릅니다. 한 턴에 쓸 수 있는 등반자는 3개뿐! 계속 굴리면 더 높이 오를 수 있지만, 쓸 수 있는 조합이 하나도 없으면 이번 턴에 오른 만큼이 모두 사라집니다. 정상 3곳을 먼저 차지하는 사람이 이깁니다.</p>
        </section>

        <section class="cs-panel cs-setup">
          <h2>새 게임 준비</h2>
          <div class="cs-fields">
            <label>인원<select data-cs="count"><option value="2">2명</option><option value="3">3명</option><option value="4">4명</option></select></label>
            <label>순서<select data-cs="first"><option value="0">1번부터</option><option value="random">무작위</option></select></label>
            <label class="cs-check"><input type="checkbox" data-cs="showOdds" checked> 실패 확률 보여 주기</label>
          </div>
          <div class="cs-slots">${[0, 1, 2, 3].map(slot).join("")}</div>
          <p class="cs-muted">각 자리를 사람 또는 컴퓨터로 정할 수 있습니다. 사람끼리 한 기기에서 번갈아 해도 됩니다.</p>
          <button class="primary" data-cs="start" type="button">게임 시작 →</button>
        </section>
      </div>

      <section data-screen="play" hidden>
        <div class="cs-score" data-cs="score"></div>
        <div class="cs-layout">
          <section class="cs-panel cs-board-panel">
            <p class="cs-status" data-cs="status" role="status" aria-live="polite"></p>
            <div class="cs-board" data-cs="board" role="group" aria-label="캔트 스탑 등반로"></div>
            <div class="cs-legend" data-cs="legend"></div>
          </section>
          <aside class="cs-side">
            <section class="cs-panel cs-dice-panel">
              <div class="cs-dice" data-cs="dice" aria-live="polite"></div>
              <div class="cs-options" data-cs="options"></div>
              <p class="cs-hint" data-cs="hint"></p>
              <div class="cs-actions">
                <button class="primary" data-cs="roll" type="button">🎲 주사위 굴리기</button>
                <button class="secondary" data-cs="stop" type="button">멈추고 기록하기</button>
                <button class="primary" data-cs="pass" type="button" hidden>다음 차례로 →</button>
              </div>
              <div class="cs-result" data-cs="final" hidden>
                <h3 data-cs="final-title"></h3>
                <p data-cs="final-text"></p>
                <button class="primary" data-cs="again" type="button">같은 설정으로 다시 하기</button>
                <button class="secondary" data-cs="restart" type="button">새 게임 준비</button>
              </div>
            </section>
            <section class="cs-panel">
              <p class="eyebrow">턴 기록</p>
              <ol class="cs-log" data-cs="log"></ol>
            </section>
          </aside>
        </div>
      </section>

      <details class="cs-rules">
        <summary>게임 규칙과 확률 이야기</summary>
        <ul>
          <li>등반로는 2부터 12까지 11개입니다. 나오기 쉬운 합일수록 길이 깁니다(7번은 13칸, 2·12번은 3칸).</li>
          <li>자기 차례에 주사위 4개를 굴려 <b>두 개씩 짝을 지어</b> 두 합을 만듭니다. 짝짓는 방법은 세 가지이고, 그중 하나를 골라 두 합에 해당하는 등반로에서 등반자(검은 말)를 한 칸씩 올립니다.</li>
          <li>한 턴에 등반자는 <b>최대 3개</b>까지만 쓸 수 있습니다. 등반자가 이미 3개 놓였다면 그 3개 등반로로만 오를 수 있고, 두 합 중 하나만 쓸 수 있으면 그 하나만 오릅니다.</li>
          <li><b>멈추기</b>: 등반자 자리에 내 베이스캠프 말을 세워 기록을 지키고 차례를 넘깁니다. 다음 턴에는 그 자리에서 이어서 오릅니다.</li>
          <li><b>계속 굴리기</b>: 쓸 수 있는 조합이 하나도 없으면 <b>실패</b>! 이번 턴에 오른 것은 모두 사라지고 차례가 넘어갑니다.</li>
          <li>정상에 오른 채로 멈추면 그 등반로를 <b>차지</b>합니다. 그 길에 있던 다른 사람의 말은 치워지고, 아무도 더 오를 수 없습니다. 정상 <b>3곳</b>을 먼저 차지하면 승리합니다.</li>
          <li><b>확률</b> 주사위 4개로 합 7을 만들 수 있을 확률은 약 64%, 합 2는 약 13%입니다(각 등반로 아래 숫자). 등반자가 3개 놓인 뒤의 실패 확률은 그 세 합 중 하나라도 만들 수 없을 확률로, 6<sup>4</sup> = 1296가지를 모두 세어 계산합니다.</li>
          <li><b>컴퓨터 전략</b> ‘보통’은 바깥 길일수록 큰 점수를 주는 <b>28의 법칙</b>으로 위험을 세다가 28점을 넘으면 멈추고, ‘어려움’은 실패 확률 × 잃을 것과 성공 확률 × 더 얻을 것의 <b>기댓값</b>을 비교합니다.</li>
        </ul>
      </details>
    </section>
  `;
}

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const initial = (name) => Array.from(String(name).trim())[0] || "?";
const pct = (x) => `${(x * 100).toFixed(1)}%`;

export function mount(root, { backToCatalog, goHome } = {}) {
  const $ = (name) => root.querySelector(`[data-cs="${name}"]`);
  let game = null;
  let settings = null;
  let aiTimer = null;
  let rolling = false;
  let hoverOption = null;

  const tag = (p) => `<b class="cs-p-${COLORS[p]}">${esc(game.players[p].name)}</b>`;
  const aiTurn = () => game && game.winner === null && isComputer(game);

  function showScreen(screen, scroll = true) {
    root.querySelectorAll("[data-screen]").forEach((el) => { el.hidden = el.dataset.screen !== screen; });
    root.querySelector('[data-nav="setup"]').hidden = screen === "setup";
    if (scroll) root.scrollIntoView({ block: "start" });
  }

  function syncSetup() {
    const count = Number($("count").value);
    root.querySelectorAll("[data-cs-slot]").forEach((el) => { el.hidden = Number(el.dataset.csSlot) >= count; });
  }

  function stopAi() {
    clearTimeout(aiTimer);
    aiTimer = null;
  }

  function scheduleAi() {
    stopAi();
    if (!aiTurn()) return;
    const level = game.players[game.turn].type;
    const delay = game.phase === "bust" ? AI_BUST_DELAY_MS : AI_DELAY_MS;
    aiTimer = setTimeout(() => {
      aiTimer = null;
      if (game.phase === "bust") game = pass(game);
      else if (game.phase === "choose") game = choose(game, chooseOption(game, level));
      else if (game.phase === "roll") game = shouldStop(game, level) ? stop(game) : roll(game);
      update();
    }, delay);
  }

  function renderScore() {
    $("score").style.setProperty("--cs-n", game.players.length);
    $("score").innerHTML = game.players.map((pl, p) => {
      const won = COLUMNS.filter((c) => game.claimed[c] === p);
      const pips = Array.from({ length: GOAL }, (_, k) => `<i class="${k < won.length ? "is-on" : ""}">${won[k] ?? ""}</i>`).join("");
      return `
      <div class="cs-player is-${COLORS[p]} ${game.winner === null && game.turn === p ? "is-turn" : ""} ${game.winner === p ? "is-winner" : ""}">
        <span class="cs-player-mark">${esc(initial(pl.name))}</span>
        <div>
          <div class="cs-player-name">${esc(pl.name)} <small>${TYPE_LABEL[pl.type]}</small></div>
          <div class="cs-player-tops" aria-label="차지한 정상 ${won.length}곳">${pips}</div>
        </div>
      </div>`;
    }).join("");
  }

  function renderBoard() {
    const preview = hoverOption !== null && game.options[hoverOption] ? applyOption(game, game.options[hoverOption]) : null;
    const runners = game.runners;
    const parts = [];
    COLUMNS.forEach((col, ci) => {
      const h = HEIGHTS[col];
      const offset = (MAX_HEIGHT - h) / 2;
      const owner = game.claimed[col];
      const runnerPos = col in runners ? runners[col] : null;
      const previewPos = preview && col in preview && preview[col] !== runnerPos ? preview[col] : null;
      for (let pos = h; pos >= 1; pos -= 1) {
        const row = offset + (h - pos) + 1;
        const markers = game.players.map((_, p) => (game.markers[p][col] === pos ? `<span class="cs-marker is-${COLORS[p]}" title="${esc(game.players[p].name)}"></span>` : "")).join("");
        const classes = [
          "cs-cell",
          pos === h ? "is-top" : "",
          owner !== null ? `is-claimed is-${COLORS[owner]}` : "",
          previewPos !== null && pos > posOf(game, col) && pos <= previewPos ? "is-preview" : ""
        ].join(" ");
        parts.push(`<div class="${classes}" style="grid-column:${ci + 1};grid-row:${row}">${markers}${runnerPos === pos ? '<span class="cs-runner" aria-label="등반자"></span>' : ""}${pos === h && owner === null ? '<span class="cs-flag">▲</span>' : ""}</div>`);
      }
      parts.push(`<div class="cs-col-label ${owner !== null ? `is-claimed is-${COLORS[owner]}` : ""} ${col in runners ? "is-active" : ""}" style="grid-column:${ci + 1};grid-row:${MAX_HEIGHT + 1}"><b>${col}</b>${practice(root) ? `<small>${Math.round(SUM_CHANCE[col] * 100)}%</small>` : ''}</div>`);
    });
    $("board").innerHTML = parts.join("");
    $("legend").innerHTML = `<span><span class="cs-runner"></span> 등반자(이번 턴)</span>${game.players.map((pl, p) => `<span><span class="cs-marker is-${COLORS[p]}"></span> ${esc(pl.name)}</span>`).join("")}${practice(root) ? '<span><small>숫자 아래 % = 한 번 굴려 그 합이 나올 확률</small></span>' : ''}`;
  }

  function renderDice() {
    const opt = hoverOption !== null ? game.options[hoverOption] : null;
    const groupOf = (i) => (opt ? opt.groups.findIndex((g) => g.includes(i)) : -1);
    $("dice").innerHTML = game.dice
      ? game.dice.map((d, i) => `<span class="cs-die ${groupOf(i) >= 0 ? `is-g${groupOf(i)}` : ""} ${rolling ? "is-rolling" : ""}" role="img" aria-label="주사위 ${d}">${dieFace(d)}</span>`).join("")
      : '<span class="cs-die is-empty">?</span>'.repeat(4);
  }

  function renderOptions() {
    const human = !aiTurn();
    $("options").innerHTML = game.phase === "choose"
      ? game.options.map((o, i) => {
        const pairs = o.groups.map(([a, b]) => `${game.dice[a]}+${game.dice[b]}`).join(" · ");
        const label = o.sums.length === 2 ? (o.sums[0] === o.sums[1] ? `${o.sums[0]}번 두 칸` : `${o.sums[0]}번 · ${o.sums[1]}번`) : `${o.sums[0]}번만`;
        return `<button type="button" class="cs-option" data-option="${i}" ${human ? "" : "disabled"}><b>${label}</b><small>${pairs}</small></button>`;
      }).join("")
      : "";
  }

  function statusText() {
    if (game.winner !== null) return `${tag(game.winner)}가 정상 3곳을 차지해 승리했습니다!`;
    const who = tag(game.turn);
    if (game.phase === "bust") {
      const lost = runnerCols(game);
      return `<span class="cs-bust">실패!</span> ${who}는 쓸 수 있는 조합이 없습니다.${lost.length ? ` 이번 턴에 오른 ${lost.join("·")}번 등반로의 전진이 사라집니다.` : ""}`;
    }
    if (aiTurn()) {
      if (game.phase === "choose") return `${who}가 조합을 고르는 중…`;
      return game.rolls ? `${who}가 더 굴릴지 고민하는 중…` : `${who}의 차례입니다. 주사위를 굴리는 중…`;
    }
    if (game.phase === "choose") return `${who}, 오를 등반로 조합을 고르세요.`;
    if (!game.rolls) return `${who}의 차례입니다. 주사위를 굴리세요.`;
    const tops = toppedCols(game);
    if (tops.length) return `${who}, ${tops.join("·")}번 정상에 올랐습니다! 지금 멈추면 차지합니다.`;
    return `${who}, 계속 굴릴까요, 멈출까요?`;
  }

  function hintText() {
    if (game.winner !== null) return "";
    if (game.phase === "choose") return "조합에 마우스를 올리면 오를 칸과 짝지은 주사위가 표시됩니다.";
    if (game.phase !== "roll" || !(practice(root) && settings.showOdds)) return "";
    const n = runnerCols(game).length;
    const p = bustChance(game);
    const used = n ? `등반자 ${n}/3개 사용 중 · ` : "";
    return `${used}지금 굴리면 실패할 확률 <b>${pct(p)}</b>${n === 3 ? ` (${runnerCols(game).sort((a, b) => a - b).join("·")} 중 하나도 못 만들 확률)` : ""}`;
  }

  function renderLog() {
    const items = game.log.map((e) => {
      const who = `<b class="cs-p-${COLORS[e.player]}">${esc(game.players[e.player].name)}</b>`;
      if (e.kind === "bust") return `<li>${who} <span>실패 (${e.dice.join(", ")})</span>${e.lost.length ? ` <em class="is-lost">${e.lost.sort((a, b) => a - b).join("·")} 잃음</em>` : ""}</li>`;
      return `<li>${who} <span>${e.cols.join("·")}번 전진 · ${e.rolls}번 굴림</span>${e.tops.length ? ` <em>${e.tops.join("·")}번 정상!</em>` : ""}</li>`;
    });
    $("log").innerHTML = items.join("") || '<li class="cs-muted cs-empty">아직 끝난 턴이 없습니다.</li>';
    $("log").scrollTop = $("log").scrollHeight;
  }

  function renderControls() {
    const human = !aiTurn() && game.winner === null;
    $("roll").hidden = game.phase !== "roll" || game.winner !== null;
    $("stop").hidden = game.phase !== "roll" || game.winner !== null;
    $("pass").hidden = !(game.phase === "bust" && human);
    $("roll").disabled = !(human && game.phase === "roll");
    $("stop").disabled = !(human && game.phase === "roll" && runnerCols(game).length);
    $("roll").textContent = game.rolls && game.phase === "roll" ? "🎲 계속 굴리기" : "🎲 주사위 굴리기";
    $("final").hidden = game.winner === null;
    if (game.winner !== null) {
      $("final-title").innerHTML = `${tag(game.winner)} 승리!`;
      const tops = COLUMNS.filter((c) => game.claimed[c] === game.winner).join("·");
      $("final-text").textContent = `${tops}번 정상 차지 · 총 ${game.turnNo}턴`;
    }
  }

  function update() {
    if (game.winner !== null) report(root, game.winner === 0 ? 'win' : 'loss', claimedCount(game, 0));
    renderScore();
    renderBoard();
    renderDice();
    renderOptions();
    $("status").innerHTML = statusText();
    $("hint").innerHTML = hintText();
    renderLog();
    renderControls();
    scheduleAi();
  }

  function startGame(reuse = false) {
    stopAi();
    if (!reuse) {
      const count = Number($("count").value);
      const players = Array.from({ length: count }, (_, i) => {
        const type = $(`type${i}`).value;
        return { name: $(`name${i}`).value.trim() || (type === "human" ? `플레이어 ${i + 1}` : `컴퓨터 ${i + 1}`), type };
      });
      settings = { players, first: $("first").value, showOdds: $("showOdds").checked };
    }
    const first = settings.first === "random" ? Math.floor(Math.random() * settings.players.length) : 0;
    game = createGame({ players: settings.players, first });
    hoverOption = null;
    $("badge").textContent = `${settings.players.length}인 · 정상 3곳`;
    showScreen("play", !reuse);
    update();
  }

  function setHover(index) {
    if (hoverOption === index) return;
    hoverOption = index;
    renderBoard();
    renderDice();
    root.querySelectorAll("[data-option]").forEach((el) => el.classList.toggle("is-hover", Number(el.dataset.option) === index));
  }

  $("count").addEventListener("change", syncSetup);
  syncSetup();
  $("start").addEventListener("click", () => startGame(false));
  $("again").addEventListener("click", () => startGame(true));
  $("restart").addEventListener("click", () => { stopAi(); showScreen("setup"); });
  $("roll").addEventListener("click", () => {
    if (aiTurn() || game.phase !== "roll") return;
    game = roll(game);
    hoverOption = null;
    rolling = true;
    update();
    setTimeout(() => { rolling = false; root.querySelectorAll(".cs-die.is-rolling").forEach((el) => el.classList.remove("is-rolling")); }, 400);
  });
  $("stop").addEventListener("click", () => {
    if (aiTurn()) return;
    game = stop(game);
    update();
  });
  $("pass").addEventListener("click", () => {
    if (aiTurn()) return;
    game = pass(game);
    update();
  });
  const options = $("options");
  options.addEventListener("click", (event) => {
    const button = event.target.closest("[data-option]");
    if (!button || button.disabled || aiTurn()) return;
    game = choose(game, Number(button.dataset.option));
    hoverOption = null;
    update();
  });
  options.addEventListener("mouseover", (event) => {
    const button = event.target.closest("[data-option]");
    setHover(button ? Number(button.dataset.option) : null);
  });
  options.addEventListener("focusin", (event) => {
    const button = event.target.closest("[data-option]");
    setHover(button ? Number(button.dataset.option) : null);
  });
  options.addEventListener("mouseleave", () => setHover(null));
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
