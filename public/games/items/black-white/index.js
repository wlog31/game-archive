import { practice, report } from "../../runtime.js";
import { COLOR_LABEL, ROUNDS, TILES, activePlayer, colorCounts, colorOf, createGame, remainingRounds, transition } from "./engine.js";
import { inferOpponent } from "./inference.js";
import { chooseTile, winProbability } from "./ai.js";

export const meta = {
  id: "black-white",
  category: "arcade",
  type: "games",
  title: "흑과 백",
  summary: "0~8 타일을 한 장씩 겨루며 상대 타일의 색과 승패만으로 숫자를 추론하는 심리·확률 게임입니다.",
  mark: "◐",
  hash: "#black-white",
  stylesheet: "./games/items/black-white/style.css",
  standalone: "./games/items/black-white/standalone.html"
};

const AI_DELAY_MS = 750;

export function render() {
  return `
    <section class="black-white playground-content-page is-active" aria-labelledby="blackWhiteTitle">
      <header class="bw-header">
        <div><p class="eyebrow">Probability Game</p><strong class="bw-brand">MATHVERSE <span>MATH PLAY</span></strong></div>
        <div class="bw-header-actions"><nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">매스버스 놀이터</button><button class="secondary small-button" data-nav="home" type="button">홈</button></nav><span class="bw-badge">1 : 1 · 9라운드</span></div>
      </header>
      <div data-screen="setup">
      <section class="bw-intro">
        <p class="eyebrow">숫자는 숨기고, 색은 드러내고</p>
        <h1 id="blackWhiteTitle">흑<span>과</span> 백</h1>
        <p>0부터 8까지의 타일로 9번 겨룹니다. 상대 타일은 색만 보입니다. 승패 결과와 색을 단서로 상대의 숫자를 추론하세요.</p>
      </section>

      <section class="bw-panel bw-setup" data-bw="setup">
        <h2>새 게임 준비</h2>
        <div class="bw-fields">
          <label>대결 방식<select data-bw="mode"><option value="ai">컴퓨터와 대결</option><option value="two">2인 대결 · 한 기기</option></select></label>
          <label data-bw="level-field">컴퓨터 수준<select data-bw="level"><option value="normal">보통 · 확률로 추론</option><option value="easy">쉬움 · 무작위</option></select></label>
          <label>플레이어 1 이름<input data-bw="name0" maxlength="10" value="나"></label>
          <label data-bw="name1-field" hidden>플레이어 2 이름<input data-bw="name1" maxlength="10" value="친구"></label>
          <label>첫 라운드 선<select data-bw="first"><option value="random">무작위</option><option value="0">플레이어 1</option><option value="1">상대</option></select></label>
        </div>
        <p class="bw-muted" data-bw="mode-help"></p>
        <button class="primary" data-bw="start" type="button">게임 시작 →</button>
      </section>
      </div>

      <section data-bw="play" data-screen="play" hidden>
        <div class="bw-score" data-bw="score"></div>
        <div class="bw-layout">
          <section class="bw-panel bw-table-panel">
            <div class="bw-title-row"><h2 data-bw="round-label"></h2><span class="bw-badge" data-bw="phase"></span></div>
            <div class="bw-table" data-bw="table"></div>
            <p class="bw-status" data-bw="status" role="status" aria-live="polite"></p>
            <div data-bw="cover" class="bw-cover" hidden>
              <p data-bw="cover-text"></p>
              <button class="primary" data-bw="unlock" type="button">내 타일 보기</button>
            </div>
            <div data-bw="hand-area" hidden>
              <p class="eyebrow" data-bw="hand-title"></p>
              <div class="bw-hand" data-bw="hand"></div>
              <button class="primary" data-bw="play-tile" type="button" disabled>타일을 고르세요</button>
            </div>
            <div data-bw="result-area" class="bw-result" hidden>
              <h3 data-bw="result-title"></h3>
              <p data-bw="result-text"></p>
              <button class="primary" data-bw="next" type="button">다음 라운드 →</button>
            </div>
            <div data-bw="final-area" class="bw-result bw-final" hidden>
              <h3 data-bw="final-title"></h3>
              <p data-bw="final-text"></p>
              <div class="bw-final-actions">
                <button class="primary" data-bw="reveal" type="button">모든 타일 공개</button>
                <button class="secondary" data-bw="restart" type="button">새 게임 준비</button>
              </div>
            </div>
          </section>
          <aside class="bw-panel bw-helper" data-bw="helper-panel">
            <p class="eyebrow">추론 도우미</p>
            <h2>상대 타일의 경우의 수</h2>
            <label class="bw-toggle"><input type="checkbox" data-bw="helper-toggle"> 확률 계산 보기</label>
            <div data-bw="helper"></div>
          </aside>
        </div>
        <section class="bw-panel">
          <h2>라운드 기록</h2>
          <div class="bw-table-scroll"><table class="bw-history"><thead data-bw="history-head"></thead><tbody data-bw="history"></tbody></table></div>
          <p class="bw-muted">기록에는 공개 정보(선, 타일 색, 승패)만 남습니다. 숫자는 게임이 끝난 뒤 공개할 수 있습니다.</p>
        </section>
      </section>

      <details class="bw-rules">
        <summary>게임 규칙</summary>
        <ul>
          <li>두 사람은 각자 0~8의 타일 9개를 가집니다. 짝수(0, 2, 4, 6, 8)는 <b>흑</b>, 홀수(1, 3, 5, 7)는 <b>백</b>입니다.</li>
          <li>매 라운드 선 플레이어가 타일 하나를 숫자가 보이지 않게 내면, 상대는 그 타일의 색만 보고 자기 타일을 냅니다.</li>
          <li>숫자가 큰 쪽이 그 라운드를 이겨 1점을 얻습니다. 같으면 무승부로 아무도 점수를 얻지 않습니다.</li>
          <li>낸 타일의 숫자는 공개하지 않고 승패만 알려 줍니다. 한 번 낸 타일은 다시 쓸 수 없습니다.</li>
          <li>라운드에서 이긴 사람이 다음 라운드의 선이 됩니다. 무승부면 선이 바뀌지 않습니다.</li>
          <li>9라운드가 끝나거나, 남은 라운드를 모두 이겨도 역전할 수 없게 되면(5점 선취 포함) 게임이 끝납니다. 점수가 높은 쪽이 승리하고, 같으면 무승부입니다.</li>
          <li>추론 도우미는 내 타일, 상대 타일의 색, 승패만으로 가능한 경우를 모두 세고, 각 경우를 같은 비중으로 보아 확률을 계산합니다.</li>
        </ul>
      </details>
    </section>
  `;
}

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const pct = (p) => `${Math.round(p * 1000) / 10}%`;

function tileHtml(tile, { back = false, extraClass = "", attrs = "" } = {}) {
  const color = colorOf(tile);
  return `<span class="bw-tile is-${color} ${back ? "is-back" : ""} ${extraClass}" ${attrs}>${back ? "" : tile}</span>`;
}

function backTileHtml(color, label) {
  return `<span class="bw-tile is-${color} is-back" aria-label="${label}"></span>`;
}

export function mount(root, { backToCatalog, goHome } = {}) {
  const $ = (name) => root.querySelector(`[data-bw="${name}"]`);
  let game = null;
  let level = "normal";
  let selected = null;
  let unlocked = null; // 2인 모드에서 지금 타일을 보고 있는 플레이어
  let revealed = false;
  let aiTimer = null;

  const isAi = () => game && game.mode === "ai";
  const name = (p) => esc(game.names[p]);

  // 준비 화면과 게임 화면을 서로 다른 화면처럼 전환한다.
  function showScreen(name, scroll = true) {
    root.querySelectorAll("[data-screen]").forEach((el) => { el.hidden = el.dataset.screen !== name; });
    root.querySelector('[data-nav="setup"]').hidden = name === "setup";
    if (scroll) root.scrollIntoView({ block: "start" });
  }

  function syncSetup() {
    const two = $("mode").value === "two";
    $("level-field").hidden = two;
    $("name1-field").hidden = !two;
    $("first").options[2].textContent = two ? "플레이어 2" : "컴퓨터";
    $("mode-help").textContent = two
      ? "한 기기를 번갈아 사용합니다. 자기 차례가 아닐 때는 화면을 보지 않기로 약속하세요."
      : "컴퓨터는 플레이어와 똑같이 공개 정보와 자기 타일만 보고 판단합니다.";
  }

  function viewer() {
    if (!game) return null;
    if (isAi()) return 0;
    return unlocked;
  }

  function scheduleAi() {
    clearTimeout(aiTimer);
    if (!isAi() || activePlayer(game) !== 1) return;
    aiTimer = setTimeout(() => {
      const tile = chooseTile(game, 1, level);
      game = transition(game, { type: "play", player: 1, tile });
      update();
    }, AI_DELAY_MS);
  }

  function renderScore() {
    $("score").innerHTML = [0, 1].map((p) => {
      const counts = colorCounts(game, p);
      const pips = Array.from({ length: 5 }, (_, i) => `<i class="${i < game.scores[p] ? "on" : ""}"></i>`).join("");
      const isLeader = game.phase !== "finished" && (game.phase === "result" ? game.nextLeader : game.leader) === p;
      return `
        <div class="bw-player ${activePlayer(game) === p ? "is-turn" : ""}">
          <div class="bw-player-name">${name(p)} ${isLeader ? '<span class="bw-lead-badge">선</span>' : ""}</div>
          <div class="bw-points"><strong>${game.scores[p]}</strong><span class="bw-pips" aria-hidden="true">${pips}</span></div>
          <div class="bw-counts">남은 타일 · <span class="bw-dot is-black"></span>흑 ${counts.black} · <span class="bw-dot is-white"></span>백 ${counts.white}</div>
        </div>`;
    }).join("");
  }

  function renderTable() {
    const slots = [];
    const leader = game.leader;
    const follower = 1 - leader;
    const last = game.history[game.history.length - 1];
    const showLast = (game.phase === "result" || game.phase === "finished") && last;
    for (const [role, p] of [["선", leader], ["후", follower]]) {
      let content = '<span class="bw-tile is-empty"></span>';
      if (showLast) {
        content = backTileHtml(colorOf(last.tiles[p]), `${COLOR_LABEL[colorOf(last.tiles[p])]} 타일`);
      } else if (game.lead && game.lead.player === p) {
        content = backTileHtml(colorOf(game.lead.tile), `${COLOR_LABEL[colorOf(game.lead.tile)]} 타일`);
      }
      const resultMark = showLast ? (last.winner === null ? "무" : last.winner === p ? "승" : "패") : "";
      slots.push(`
        <div class="bw-slot">
          <small>${role} · ${name(p)}</small>
          ${content}
          <b class="bw-mark ${resultMark === "승" ? "is-win" : ""}">${resultMark}</b>
        </div>`);
    }
    $("table").innerHTML = slots.join('<span class="bw-vs">VS</span>');
  }

  function statusText() {
    const active = activePlayer(game);
    if (game.phase === "lead") {
      if (isAi() && active === 1) return `${name(1)}가 선으로 타일을 고르는 중…`;
      return `${name(active)}의 선 차례입니다. 숫자는 숨겨지고 색만 공개됩니다.`;
    }
    if (game.phase === "follow") {
      const color = COLOR_LABEL[colorOf(game.lead.tile)];
      if (isAi() && active === 1) return `${name(0)}: <b>${color}</b> 타일 제출 · 컴퓨터가 고르는 중…`;
      return `선 ${name(game.lead.player)}: <b>${color}</b> 타일 제출 · 이제 ${name(active)}의 차례입니다.`;
    }
    return "";
  }

  function renderControls() {
    const active = activePlayer(game);
    const humanTurn = active !== null && !(isAi() && active === 1);
    const needCover = !isAi() && humanTurn && unlocked !== active;
    $("cover").hidden = !needCover;
    if (needCover) {
      $("cover-text").innerHTML = `<b>${name(active)}</b>의 차례입니다.<br>${name(1 - active)}, 지금은 화면을 보지 마세요.`;
      $("unlock").textContent = `${game.names[active]}의 타일 보기`;
    }
    const showHand = humanTurn && !needCover;
    $("hand-area").hidden = !showHand;
    if (showHand) {
      $("hand-title").textContent = `${game.names[active]}의 타일`;
      $("hand").innerHTML = TILES.map((t) => {
        const has = game.hands[active].includes(t);
        return `<button type="button" class="bw-tile-button" data-tile="${t}" ${has ? "" : "disabled"} aria-pressed="${selected === t}" aria-label="${COLOR_LABEL[colorOf(t)]} ${t}${has ? "" : " (사용함)"}">${tileHtml(t, { extraClass: `${has ? "" : "is-used"} ${selected === t ? "is-selected" : ""}` })}</button>`;
      }).join("");
      $("play-tile").disabled = selected === null;
      $("play-tile").textContent = selected === null ? "타일을 고르세요" : `${COLOR_LABEL[colorOf(selected)]} ${selected} 내기`;
    }

    $("result-area").hidden = game.phase !== "result";
    $("final-area").hidden = game.phase !== "finished";
    const last = game.history[game.history.length - 1];
    if ((game.phase === "result" || game.phase === "finished") && last) {
      const text = last.winner === null ? "무승부! 숫자가 같았습니다." : `${name(last.winner)}의 승리! 숫자가 더 컸습니다.`;
      $("result-title").innerHTML = `${last.round}라운드 결과`;
      $("result-text").innerHTML = `${text} 다음 라운드 선: <b>${name(game.nextLeader)}</b>`;
    }
    if (game.phase === "finished") {
      const w = game.winner;
      $("final-title").innerHTML = w === "draw" ? "무승부" : `${name(w)} 승리!`;
      const early = remainingRounds(game) > 0 ? ` (남은 ${remainingRounds(game)}라운드로는 역전할 수 없어 종료)` : "";
      $("final-text").innerHTML = `${name(0)} ${game.scores[0]} : ${game.scores[1]} ${name(1)}${early}`;
      $("reveal").hidden = revealed;
    }
  }

  function renderHelper() {
    if (!practice(root)) { $("helper").replaceChildren(); return; }
    const me = viewer();
    const panel = $("helper-panel");
    if (me === null || game.phase === "finished") {
      panel.hidden = !(game.phase === "finished");
      if (game.phase === "finished") $("helper").innerHTML = '<p class="bw-muted">게임이 끝났습니다. 아래에서 모든 타일을 공개해 추론을 확인해 보세요.</p>';
      return;
    }
    panel.hidden = false;
    if (!$("helper-toggle").checked) {
      $("helper").innerHTML = '<p class="bw-muted">체크하면 지금까지의 색·승패로 가능한 경우를 세어 상대 타일의 확률을 보여 줍니다.</p>';
      return;
    }
    const info = inferOpponent(game, me);
    const opp = 1 - me;
    const bars = (dist) => Object.entries(dist).filter(([, p]) => p > 0).map(([v, p]) => `
      <div class="bw-bar-row">${tileHtml(Number(v), { extraClass: "is-mini" })}<span class="bw-bar"><span style="width:${p * 100}%"></span></span><small>${pct(p)}</small></div>`).join("");
    let html = `<p class="bw-cases">가능한 경우 <strong>${info.cases.toLocaleString()}</strong>가지</p>`;
    if (info.pending) {
      const myHand = game.hands[me];
      const best = myHand.map((t) => ({ t, w: winProbability(info.pending.dist, t), d: info.pending.dist[t] || 0 }));
      html += `<h3>방금 나온 ${name(opp)}의 ${COLOR_LABEL[info.pending.color]} 타일</h3>${bars(info.pending.dist)}
        <details class="bw-sub"><summary>내 타일별 이길 확률</summary>
          ${best.map(({ t, w, d }) => `<div class="bw-bar-row">${tileHtml(t, { extraClass: "is-mini" })}<span class="bw-bar is-win"><span style="width:${w * 100}%"></span></span><small>승 ${pct(w)} · 무 ${pct(d)}</small></div>`).join("")}
        </details>`;
    }
    if (info.rounds.length) {
      html += `<h3>지난 라운드 ${name(opp)}의 타일 후보</h3><ul class="bw-candidates">${info.rounds.map((r) => `
        <li><span>${r.round}R · ${COLOR_LABEL[r.color]}</span>${Object.keys(r.dist).map((v) => tileHtml(Number(v), { extraClass: "is-mini" })).join("")}</li>`).join("")}</ul>`;
    }
    html += `<h3>${name(opp)}에게 아직 남아 있을 확률</h3>${TILES.map((t) => `
      <div class="bw-bar-row">${tileHtml(t, { extraClass: "is-mini" })}<span class="bw-bar"><span style="width:${info.remaining[t] * 100}%"></span></span><small>${pct(info.remaining[t])}</small></div>`).join("")}`;
    $("helper").innerHTML = html;
  }

  function renderHistory() {
    const showNumbers = revealed;
    const mineCol = isAi() && !revealed;
    $("history-head").innerHTML = `<tr><th>라운드</th><th>선</th><th>${name(0)}</th><th>${name(1)}</th><th>결과</th>${mineCol ? "<th>내 숫자</th>" : ""}</tr>`;
    $("history").innerHTML = game.history.map((h) => {
      const cell = (p) => showNumbers ? tileHtml(h.tiles[p], { extraClass: "is-mini" }) : backTileHtml(colorOf(h.tiles[p]), COLOR_LABEL[colorOf(h.tiles[p])]).replace("bw-tile", "bw-tile is-mini");
      const result = h.winner === null ? "무승부" : `${name(h.winner)} 승`;
      return `<tr><td>${h.round}</td><td>${name(h.leader)}</td><td>${cell(0)}</td><td>${cell(1)}</td><td>${result}</td>${mineCol ? `<td>${tileHtml(h.tiles[0], { extraClass: "is-mini" })}</td>` : ""}</tr>`;
    }).join("") || `<tr><td colspan="6" class="bw-muted">아직 기록이 없습니다.</td></tr>`;
  }

  function update() {
    if (game.phase === 'finished') report(root, game.scores[0] === game.scores[1] ? 'draw' : game.scores[0] > game.scores[1] ? 'win' : 'loss', game.scores[0]);
    $("round-label").textContent = `ROUND ${Math.min(game.round, ROUNDS)} / ${ROUNDS}`;
    $("phase").textContent = { lead: "선 타일", follow: "후 타일", result: "결과", finished: "게임 종료" }[game.phase];
    renderScore();
    renderTable();
    $("status").innerHTML = statusText();
    renderControls();
    renderHelper();
    renderHistory();
    scheduleAi();
  }

  function startGame() {
    clearTimeout(aiTimer);
    const mode = $("mode").value;
    level = $("level").value;
    const n0 = $("name0").value.trim() || "플레이어 1";
    const n1 = mode === "ai" ? "컴퓨터" : $("name1").value.trim() || "플레이어 2";
    const first = $("first").value === "random" ? null : Number($("first").value);
    game = createGame({ mode, names: [n0, n1], firstLeader: first });
    selected = null;
    unlocked = null;
    revealed = false;
    $("helper-toggle").checked = practice(root);
    showScreen("play");
    update();
  }

  $("mode").addEventListener("change", syncSetup);
  syncSetup();
  $("start").addEventListener("click", startGame);
  $("unlock").addEventListener("click", () => {
    unlocked = activePlayer(game);
    selected = null;
    update();
  });
  $("hand").addEventListener("click", (event) => {
    const button = event.target.closest("[data-tile]");
    if (!button || button.disabled) return;
    selected = Number(button.dataset.tile);
    update();
  });
  $("play-tile").addEventListener("click", () => {
    const active = activePlayer(game);
    if (selected === null || active === null) return;
    const before = game;
    game = transition(game, { type: "play", player: active, tile: selected });
    if (game === before) return;
    selected = null;
    unlocked = null;
    update();
  });
  $("next").addEventListener("click", () => {
    game = transition(game, { type: "next" });
    unlocked = null;
    update();
  });
  $("reveal").addEventListener("click", () => {
    revealed = true;
    update();
  });
  $("restart").addEventListener("click", () => {
    clearTimeout(aiTimer);
    showScreen("setup");
  });
  $("helper-toggle").addEventListener("change", () => game && renderHelper());
  root.querySelector(".game-nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-nav]");
    if (!button) return;
    clearTimeout(aiTimer);
    if (button.dataset.nav === "setup") showScreen("setup");
    else if (button.dataset.nav === "playground") backToCatalog?.();
    else goHome?.();
  });
  showScreen("setup", false);

  return () => clearTimeout(aiTimer);
}
