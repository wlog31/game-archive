import { practice, report } from "../../runtime.js";
import {
  COLORS, MAX_COLORS, MAX_PEGS, MIN_COLORS, MIN_PEGS, allCodes, bestGuess, codeKey, feedbackOutcomes,
  filterCandidates, infoLowerBound, isConsistent, partition, randomCode, score, totalCodes
} from "./engine.js";

export const meta = {
  id: "code-breaker",
  category: "arcade",
  type: "games",
  title: "코드 브레이커",
  summary: "숨겨진 색 코드를 검정·흰 키 핀 힌트만으로 추리합니다. 혼자, 컴퓨터와, 친구와 동시에 출제하고 번갈아 추측하는 코드 브레이킹 게임.",
  mark: "🔐",
  hash: "#code-breaker",
  stylesheet: "./games/items/code-breaker/style.css",
  standalone: "./games/items/code-breaker/standalone.html"
};

const MODE_LABEL = { solo: "혼자 추리", ai: "컴퓨터가 추리", duel: "둘이 대결" };

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const formatTime = (ms) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const bits = (before, after) => (after > 0 ? Math.log2(before / after) : 0);

function pegHtml(color, { size = "", label = true, extra = "" } = {}) {
  if (color === null || color === undefined) return `<span class="cb-peg is-empty ${size} ${extra}" aria-label="빈 칸"></span>`;
  const c = COLORS[color];
  return `<span class="cb-peg ${size} ${extra}" style="--peg:${c.hex}" data-light="${color === 4 || color === 1 ? "1" : "0"}" aria-label="${c.name}">${label ? color + 1 : ""}</span>`;
}

function keysHtml(fb, pegs) {
  const pins = [];
  for (let i = 0; i < fb.black; i += 1) pins.push('<i class="cb-key is-black"></i>');
  for (let i = 0; i < fb.white; i += 1) pins.push('<i class="cb-key is-white"></i>');
  while (pins.length < pegs) pins.push('<i class="cb-key"></i>');
  return `<span class="cb-keys" style="--cols:${Math.ceil(pegs / 2)}" aria-label="검정 ${fb.black}, 흰색 ${fb.white}">${pins.join("")}</span>`;
}

export function render() {
  return `
    <section class="code-breaker playground-content-page is-active" aria-labelledby="codeBreakerTitle">
      <header class="cb-header">
        <div><p class="eyebrow">Logic Deduction</p><strong class="cb-brand">MATHVERSE <span>MATH PLAY</span></strong></div>
        <div class="cb-header-actions"><nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">매스버스 놀이터</button><button class="secondary small-button" data-nav="home" type="button">홈</button></nav><span class="cb-badge" data-cb="badge">코드 브레이커</span></div>
      </header>

      <div data-screen="setup">
        <section class="cb-intro">
          <p class="eyebrow">힌트로 비밀을 깨라</p>
          <h1 id="codeBreakerTitle">코드 <span>브레이커</span></h1>
          <p>코드메이커가 색깔 핀 4개로 <b>비밀 코드</b>를 숨깁니다(같은 색을 여러 번 써도 됩니다). 코드브레이커가 추측을 내놓을 때마다 <b>검정 핀</b>은 “색과 자리가 모두 맞은 핀 수”, <b>흰 핀</b>은 “색은 있지만 자리가 틀린 핀 수”를 알려 줍니다. 어느 핀이 맞았는지는 알려 주지 않으니, 힌트를 조합해 정해진 기회 안에 코드를 맞혀 보세요.</p>
        </section>

        <section class="cb-panel cb-setup">
          <h2>게임 방식</h2>
          <div class="cb-modes" role="radiogroup" aria-label="게임 방식">
            <label class="cb-mode"><input type="radio" name="cb-mode" value="solo" checked><span><b>혼자 추리</b><small>컴퓨터가 무작위로 숨긴 코드를 맞힙니다.</small></span></label>
            <label class="cb-mode"><input type="radio" name="cb-mode" value="ai"><span><b>컴퓨터가 추리</b><small>내가 코드를 숨기면 컴퓨터가 미니맥스 전략으로 맞힙니다.</small></span></label>
            <label class="cb-mode"><input type="radio" name="cb-mode" value="duel"><span><b>둘이 대결</b><small>각자 코드를 숨긴 뒤 번갈아 상대 코드를 맞힙니다.</small></span></label>
          </div>
          <div class="cb-fields">
            <label>색 수<select data-cb="colors">${range(MIN_COLORS, MAX_COLORS).map((n) => `<option value="${n}" ${n === 6 ? "selected" : ""}>${n}가지</option>`).join("")}</select></label>
            <label>핀 수(코드 길이)<select data-cb="pegs">${range(MIN_PEGS, MAX_PEGS).map((n) => `<option value="${n}" ${n === 4 ? "selected" : ""}>${n}개</option>`).join("")}</select></label>
            <label>추측 기회<select data-cb="rows">${[8, 10, 12].map((n) => `<option value="${n}" ${n === 10 ? "selected" : ""}>${n}번</option>`).join("")}</select></label>
            <label>같은 색 중복<select data-cb="dup"><option value="1" selected>허용</option><option value="0">허용 안 함</option></select></label>
          </div>
          <div class="cb-fields" data-cb="duel-fields" hidden>
            <label>플레이어 1<input data-cb="name0" maxlength="10" value="플레이어 1"></label>
            <label>플레이어 2<input data-cb="name1" maxlength="10" value="플레이어 2"></label>
            <label>라운드 수<select data-cb="rounds">${[1, 2, 3].map((n) => `<option value="${n}" ${n === 2 ? "selected" : ""}>${n}라운드</option>`).join("")}</select></label>
          </div>
          <label class="cb-check"><input type="checkbox" data-cb="assist" checked> 추리 도우미: 남은 후보 수·정보량 표시, 앞선 힌트와 모순되는 추측 알림</label>
          <p class="cb-muted" data-cb="space"></p>
          <p class="cb-warn" data-cb="setup-error" hidden></p>
          <button class="primary" data-cb="start" type="button">게임 시작 →</button>
        </section>
      </div>

      <section data-screen="secret" hidden>
        <section class="cb-panel cb-secret-panel">
          <p class="eyebrow" data-cb="secret-eyebrow">코드메이커 차례</p>
          <h2 data-cb="secret-title">비밀 코드 정하기</h2>
          <p class="cb-muted" data-cb="secret-text"></p>
          <div class="cb-slots cb-slots-big" data-cb="secret-slots"></div>
          <div class="cb-palette" data-cb="secret-palette"></div>
          <p class="cb-warn" data-cb="secret-error" hidden></p>
          <div class="cb-actions">
            <button class="secondary" data-cb="secret-clear" type="button">지우기</button>
            <button class="secondary" data-cb="secret-random" type="button">무작위로 정하기</button>
            <button class="secondary" data-cb="secret-peek" type="button" aria-pressed="false">코드 가리기</button>
            <button class="primary" data-cb="secret-ok" type="button">이 코드로 숨기기 →</button>
          </div>
        </section>
      </section>

      <section data-screen="play" hidden>
        <div class="cb-stats" data-cb="stats"></div>
        <div class="cb-layout">
          <section class="cb-panel cb-board-panel">
            <p class="cb-status" data-cb="status" role="status" aria-live="polite"></p>
            <div class="cb-board" data-cb="board"></div>
            <div class="cb-input" data-cb="input">
              <div class="cb-slots" data-cb="slots"></div>
              <div class="cb-palette" data-cb="palette"></div>
              <p class="cb-muted cb-keyhelp">키보드: 숫자 1–<span data-cb="maxkey">6</span> 색 넣기 · Backspace 지우기 · Enter 확인 · 칸을 누르면 그 칸을 다시 고릅니다</p>
              <div class="cb-actions">
                <button class="secondary" data-cb="clear" type="button">지우기</button>
                <button class="secondary" data-cb="hint" type="button">힌트</button>
                <button class="secondary" data-cb="giveup" type="button">포기</button>
                <button class="primary" data-cb="submit" type="button">추측 확인</button>
              </div>
            </div>
            <div class="cb-input" data-cb="ai-controls" hidden>
              <div class="cb-actions">
                <button class="primary" data-cb="ai-step" type="button">컴퓨터 다음 추측</button>
                <button class="secondary" data-cb="ai-auto" type="button">끝까지 자동 진행</button>
              </div>
            </div>
            <div class="cb-result" data-cb="final" hidden>
              <h3 data-cb="final-title"></h3>
              <p data-cb="final-text"></p>
              <div class="cb-actions">
                <button class="primary" data-cb="next" type="button">다음 게임 →</button>
                <button class="secondary" data-cb="restart" type="button">설정 바꾸기</button>
              </div>
            </div>
          </section>
          <aside class="cb-panel cb-side">
            <p class="eyebrow">추리 노트</p>
            <h2 data-cb="side-title">후보는 몇 개 남았을까?</h2>
            <div data-cb="side"></div>
            <div class="cb-scoreboard" data-cb="scoreboard" hidden></div>
          </aside>
        </div>
      </section>

      <details class="cb-rules">
        <summary>게임 규칙과 수학 이야기</summary>
        <ul>
          <li><b>구성</b> 코드메이커가 정해진 색 가운데에서 핀 4개(설정에 따라 3~5개)를 골라 비밀 코드를 만듭니다. 기본은 같은 색 중복 허용.</li>
          <li><b>추측과 피드백</b> 코드브레이커가 추측 코드를 내면 <b>검정 핀</b> = 색과 위치가 모두 맞은 핀 수, <b>흰 핀</b> = 색은 맞지만 위치가 틀린 핀 수. 키 핀은 순서와 상관없습니다(예: 검정 2·흰 1 → 둘은 완벽히 맞고 하나는 색만 맞음).</li>
          <li><b>중복 색 계산</b> 같은 색은 한 번씩만 짝지어 셉니다. 비밀이 빨강·노랑·초록·파랑일 때 빨강·빨강·빨강·빨강을 내면 검정 1·흰 0입니다.</li>
          <li><b>승패</b> 기회(보통 10번) 안에 검정 핀 4개를 받으면 브레이커 승리, 못 맞히면 메이커 승리.</li>
          <li><b>둘이 대결</b> 두 사람이 먼저 각자의 비밀 코드를 정한 뒤 번갈아 상대 코드를 추측합니다. 같은 화면에서는 상대가 보지 않도록 코드를 차례로 입력합니다. 선공이 맞혀도 후공에게 같은 횟수의 기회를 줍니다. 같은 횟수로 둘 다 맞히거나 둘 다 기회를 소진하면 무승부입니다. 라운드 승자는 1점을 얻고, 다음 라운드는 선공을 바꿉니다. 최종 점수가 높은 사람이 이깁니다.</li>
          <li><b>경우의 수</b> 6색 4핀 중복 허용이면 6⁴ = 1296가지 코드가 가능합니다. 추측 하나는 이 코드들을 피드백(가능한 것은 14가지)에 따라 무리로 나누고, 실제 피드백이 속한 무리만 후보로 남습니다.</li>
          <li><b>정보량</b> 후보가 N개에서 M개로 줄었다면 log₂(N/M) 비트의 정보를 얻은 셈입니다. 1296가지는 약 10.3비트이므로, 이 비트를 빠르게 모으는 추측이 좋은 추측입니다.</li>
          <li><b>미니맥스 전략</b> 1977년 도널드 커누스는 “어떤 피드백이 나와도 남는 후보 수의 최댓값이 가장 작은 추측”을 고르는 방법으로 6색 4핀 코드를 <b>언제나 5번 이내</b>에 맞힐 수 있음을 보였습니다. 첫 추측은 빨강·빨강·노랑·노랑 같은 ‘AABB’ 꼴이 최악의 경우 256개만 남겨 가장 좋습니다. ‘컴퓨터가 추리’ 모드가 이 전략을 씁니다.</li>
        </ul>
      </details>
    </section>
  `;
}

export function mount(root, { backToCatalog, goHome } = {}) {
  const $ = (name) => root.querySelector(`[data-cb="${name}"]`);
  let settings = { mode: "solo", colors: 6, pegs: 4, rows: 10, dup: true, assist: true, rounds: 2, names: ["플레이어 1", "플레이어 2"] };
  let universe = [];       // 가능한 모든 코드
  let game = null;         // { secret, history, candidates, current, cursor, over, won, hints, startedAt, endedAt }
  let duel = null;         // Round scores, two hidden codes and separate guess boards.
  let secretDraft = [];
  let secretCursor = 0;
  let secretHidden = false;
  let clock = null;
  let autoTimer = null;
  let screen = "setup";

  const maker = () => (duel ? duel.secrets.findIndex(s => s === null) : null);
  const breaker = () => (duel ? duel.turn : null);

  function showScreen(name, scroll = true) {
    screen = name;
    root.querySelectorAll("[data-screen]").forEach((el) => { el.hidden = el.dataset.screen !== name; });
    root.querySelector('[data-nav="setup"]').hidden = name === "setup";
    if (name !== "play") stopTimers();
    if (scroll) root.scrollIntoView({ block: "start" });
  }

  function stopTimers() {
    clearInterval(clock);
    clock = null;
    clearInterval(autoTimer);
    autoTimer = null;
  }

  // ---------- 설정 화면 ----------
  function readSettings() {
    const mode = root.querySelector('input[name="cb-mode"]:checked').value;
    return {
      mode,
      colors: Number($("colors").value),
      pegs: Number($("pegs").value),
      rows: Number($("rows").value),
      dup: $("dup").value === "1",
      assist: $("assist").checked,
      rounds: Number($("rounds").value),
      names: [$("name0").value.trim() || "플레이어 1", $("name1").value.trim() || "플레이어 2"]
    };
  }

  function updateSetup() {
    const s = readSettings();
    $("duel-fields").hidden = s.mode !== "duel";
    const error = !s.dup && s.colors < s.pegs ? `중복을 허용하지 않으려면 색 수(${s.colors})가 핀 수(${s.pegs}) 이상이어야 합니다.` : "";
    $("setup-error").hidden = !error;
    $("setup-error").textContent = error;
    $("start").disabled = Boolean(error);
    if (!error) {
      const n = totalCodes(s.colors, s.pegs, s.dup);
      const formula = s.dup ? `${s.colors}<sup>${s.pegs}</sup>` : `${s.colors}P${s.pegs}`;
      $("space").innerHTML = `가능한 코드: ${formula} = <b>${n.toLocaleString()}가지</b> · 피드백 종류 ${feedbackOutcomes(s.pegs)}가지 · 정보 이론으로 본 최소 추측 수 약 <b>${infoLowerBound(s.colors, s.pegs, s.dup)}번</b>(log<sub>${feedbackOutcomes(s.pegs)}</sub> ${n.toLocaleString()} 올림)`;
    }
  }

  function newDuel() {
    return { index: 0, total: settings.rounds, scores: [0, 0], log: [], secrets: [null, null], games: [], turn: 0, done: false };
  }

  function startMatch() {
    settings = readSettings();
    universe = allCodes(settings.colors, settings.pegs, settings.dup);
    duel = settings.mode === "duel" ? newDuel() : null;
    nextGame(true);
  }

  function nextGame(scroll) {
    if (settings.mode === "solo") beginGame(randomCode(settings.colors, settings.pegs, settings.dup), scroll);
    else openSecret(scroll);
  }

  // ---------- 비밀 코드 정하기 ----------
  function openSecret(scroll) {
    secretDraft = Array(settings.pegs).fill(null);
    secretCursor = 0;
    secretHidden = false;
    if (settings.mode === "ai") {
      $("secret-eyebrow").textContent = "내가 코드메이커";
      $("secret-title").textContent = "컴퓨터가 맞힐 비밀 코드를 정하세요";
      $("secret-text").textContent = "정한 코드는 컴퓨터에게 보이지 않습니다. 컴퓨터는 피드백만 보고 추리합니다. 어려워 보이는 코드를 골라 보세요!";
    } else {
      const m = settings.names[maker()];
      const b = settings.names[1 - maker()];
      $("secret-eyebrow").textContent = `${duel.index + 1} / ${duel.total}라운드 · 코드메이커 ${m}`;
      $("secret-title").textContent = `${m}님이 비밀 코드를 정합니다`;
      $("secret-text").textContent = `${b}님은 화면을 보지 마세요! 두 사람 모두 코드를 숨긴 후 번갈아 추측합니다.`;
    }
    $("badge").textContent = badgeText();
    renderSecret();
    showScreen("secret", scroll);
  }

  function paletteHtml() {
    return COLORS.slice(0, settings.colors).map((c, i) => `<button type="button" class="cb-swatch" data-color="${i}" aria-label="${c.name} (${i + 1})">${pegHtml(i)}<small>${c.name}</small></button>`).join("");
  }

  function slotsHtml(code, cursor, hidden = false) {
    return code.map((c, i) => `<button type="button" class="cb-slot ${i === cursor ? "is-cursor" : ""}" data-slot="${i}" aria-label="${i + 1}번째 칸">${hidden && c !== null ? '<span class="cb-peg is-hidden">?</span>' : pegHtml(c)}</button>`).join("");
  }

  function renderSecret() {
    $("secret-slots").innerHTML = slotsHtml(secretDraft, secretCursor, secretHidden);
    $("secret-palette").innerHTML = paletteHtml();
    $("secret-peek").textContent = secretHidden ? "코드 보이기" : "코드 가리기";
    $("secret-peek").setAttribute("aria-pressed", String(secretHidden));
    const full = secretDraft.every((c) => c !== null);
    const dupError = full && !settings.dup && new Set(secretDraft).size < settings.pegs;
    $("secret-error").hidden = !dupError;
    $("secret-error").textContent = dupError ? "같은 색을 두 번 쓸 수 없는 설정입니다." : "";
    $("secret-ok").disabled = !full || dupError;
  }

  // ---------- 게임 ----------
  function badgeText() {
    const base = `${MODE_LABEL[settings.mode]} · ${settings.colors}색 ${settings.pegs}핀`;
    return duel ? `${base} · ${duel.index + 1}/${duel.total}라운드` : base;
  }

  function beginGame(secret, scroll = false) {
    stopTimers();
    game = {
      secret,
      history: [],
      candidates: universe,
      current: Array(settings.pegs).fill(null),
      cursor: 0,
      over: false,
      won: false,
      hints: 0,
      note: "",
      startedAt: Date.now(),
      endedAt: null
    };
    clock = setInterval(renderStats, 1000);
    $("badge").textContent = badgeText();
    $("maxkey").textContent = settings.colors;
    $("palette").innerHTML = paletteHtml();
    showScreen("play", scroll);
    update();
  }

  const turns = () => game.history.length;
  const elapsed = () => (game.endedAt ?? Date.now()) - game.startedAt;

  function makeGuess(code) {
    const fb = score(game.secret, code);
    const before = game.candidates.length;
    const consistent = isConsistent(code, game.history);
    game.candidates = filterCandidates(game.candidates, code, fb);
    game.history.push({ code: code.slice(), fb, before, after: game.candidates.length, consistent });
    if (duel) game.won = fb.black === settings.pegs;
    else if (fb.black === settings.pegs) finish(true);
    else if (turns() >= settings.rows) finish(false);
  }

  function finish(won) {
    game.over = true;
    game.won = won;
    game.endedAt = Date.now();
    clearInterval(clock);
    clock = null;
    clearInterval(autoTimer);
    autoTimer = null;
  }

  function advanceDuel() {
    const first = duel.index % 2;
    if (duel.turn !== first && (duel.games.some(g => g.won) || turns() >= settings.rows)) {
      const [a, b] = duel.games.map(g => g.won);
      const winner = a === b ? -1 : a ? 0 : 1;
      if (winner !== -1) duel.scores[winner] += 1;
      duel.done = true;
      duel.log.push({ winner, turns: turns() });
      for (const g of duel.games) { g.over = true; g.endedAt = Date.now(); }
      clearInterval(clock);
    } else {
      duel.turn = 1 - duel.turn;
      game = duel.games[duel.turn];
    }
    $("badge").textContent = badgeText();
  }

  function stars() {
    if (!game.won) return 0;
    const lb = infoLowerBound(settings.colors, settings.pegs, settings.dup);
    if (turns() <= lb + 2) return 3;
    if (turns() <= lb + 4) return 2;
    return 1;
  }

  function renderStats() {
    if (!game) return;
    const items = [
      ["추측", `${turns()} / ${settings.rows}`],
      ["남은 기회", `${settings.rows - turns()}`],
      ["남은 후보", (!duel && settings.assist) || game.over || settings.mode === "ai" ? game.candidates.length.toLocaleString() : "?"],
      ["얻은 정보", (!duel && settings.assist) || game.over || settings.mode === "ai" ? `${bits(universe.length, game.candidates.length || 1).toFixed(1)} / ${Math.log2(universe.length).toFixed(1)}비트` : "?"],
      ["시간", formatTime(elapsed())]
    ];
    $("stats").innerHTML = items.filter(([label]) => practice(root) || !["남은 후보", "얻은 정보"].includes(label)).map(([label, value]) => `<div class="cb-stat"><span>${label}</span><strong>${value}</strong></div>`).join("");
  }

  function renderBoard() {
    const showInfo = !duel && practice(root) && (settings.assist || settings.mode === "ai" || game.over);
    const rows = [];
    const secretRow = game.over || (settings.mode === "ai")
      ? game.secret.map((c) => pegHtml(c)).join("")
      : game.secret.map(() => '<span class="cb-peg is-hidden">?</span>').join("");
    rows.push(`<div class="cb-row cb-secret-row"><span class="cb-num">비밀</span><span class="cb-pegs">${secretRow}</span><span class="cb-info">${game.over ? (game.won ? "정답 공개" : "못 맞혔어요") : settings.mode === "ai" ? "컴퓨터에게는 안 보여요" : "숨겨진 코드"}</span></div>`);
    for (let i = 0; i < settings.rows; i += 1) {
      const h = game.history[i];
      if (h) {
        const info = showInfo
          ? `후보 ${h.before.toLocaleString()} → <b>${h.after.toLocaleString()}</b> <small>(+${bits(h.before, h.after || 1).toFixed(2)}비트)</small>${h.consistent ? "" : ' <em class="cb-tag">모순</em>'}`
          : `검정 ${h.fb.black} · 흰 ${h.fb.white}`;
        const win = h.fb.black === settings.pegs;
        rows.push(`<div class="cb-row ${win ? "is-win" : ""}"><span class="cb-num">${i + 1}</span><span class="cb-pegs">${h.code.map((c) => pegHtml(c)).join("")}</span>${keysHtml(h.fb, settings.pegs)}<span class="cb-info">${info}</span></div>`);
      } else {
        const active = !game.over && i === turns() && settings.mode !== "ai";
        const pegs = active ? game.current.map((c) => pegHtml(c)).join("") : game.secret.map(() => pegHtml(null, { extra: "is-ghost" })).join("");
        rows.push(`<div class="cb-row ${active ? "is-active" : "is-future"}"><span class="cb-num">${i + 1}</span><span class="cb-pegs">${pegs}</span>${keysHtml({ black: 0, white: 0 }, settings.pegs)}<span class="cb-info"></span></div>`);
      }
    }
    $("board").innerHTML = rows.join("");
  }

  function statusText() {
    if (game.note) return game.note;
    const who = duel ? `<b>${esc(settings.names[breaker()])}</b>님 차례 · ` : "";
    if (game.over) {
      if (game.won) return settings.mode === "ai" ? `컴퓨터가 <b>${turns()}번</b> 만에 코드를 깼습니다.` : `${who}<b>${turns()}번</b> 만에 코드를 깼습니다!`;
      return settings.mode === "ai" ? "컴퓨터가 기회 안에 맞히지 못했습니다. 코드메이커 승리!" : "기회를 모두 썼습니다. 코드메이커 승리!";
    }
    if (settings.mode === "ai") {
      return turns() ? `후보 <b>${game.candidates.length.toLocaleString()}개</b>가 남았습니다. ‘컴퓨터 다음 추측’을 눌러 보세요.` : "‘컴퓨터 다음 추측’을 누르면 컴퓨터가 첫 추측을 냅니다.";
    }
    if (!turns()) return `${who}색을 골라 ${settings.pegs}칸을 채우고 ‘추측 확인’을 누르세요.`;
    const last = game.history.at(-1);
    return `${who}검정 ${last.fb.black} · 흰 ${last.fb.white}. 남은 기회 <b>${settings.rows - turns()}번</b>.`;
  }

  function renderInput() {
    const human = settings.mode !== "ai";
    $("input").hidden = !human || game.over;
    $("ai-controls").hidden = human || game.over;
    if (human && !game.over) {
      $("slots").innerHTML = slotsHtml(game.current, game.cursor);
      const full = game.current.every((c) => c !== null);
      $("submit").disabled = !full;
      $("clear").disabled = game.current.every((c) => c === null);
      $("hint").textContent = game.hints ? `힌트 (${game.hints})` : "힌트";
      $("hint").hidden = Boolean(duel);
    }
    $("giveup").hidden = Boolean(duel);
    $("ai-auto").textContent = autoTimer ? "자동 진행 멈추기" : "끝까지 자동 진행";
  }

  function renderFinal() {
    if (game.over && (!duel || duel.log.length >= duel.total)) report(root, duel ? (duel.scores[0] === duel.scores[1] ? 'draw' : duel.scores[0] > duel.scores[1] ? 'win' : 'loss') : game.won ? 'win' : 'loss', duel ? duel.scores[0] : turns());
    $("final").hidden = !game.over;
    if (!game.over) return;
    const secretPegs = `<span class="cb-pegs">${game.secret.map((c) => pegHtml(c)).join("")}</span>`;
    if (duel) {
      const last = duel.log.at(-1);
      const done = duel.log.length >= duel.total;
      $("final-title").textContent = last.winner === -1 ? "라운드 무승부" : `${settings.names[last.winner]}님 라운드 승리!`;
      $("final-text").textContent = `${last.turns}번씩 추측 · ${settings.names[0]} ${duel.scores[0]} : ${duel.scores[1]} ${settings.names[1]}${done ? duel.scores[0] === duel.scores[1] ? " · 최종 무승부" : ` · ${settings.names[duel.scores[0] > duel.scores[1] ? 0 : 1]}님 최종 승리!` : ""}`;
      $("next").textContent = done ? "같은 설정으로 새 대결 →" : "다음 라운드 →";
    } else if (settings.mode === "ai") {
      $("final-title").innerHTML = `${secretPegs} ${game.won ? "컴퓨터 해독 성공" : "컴퓨터 해독 실패"}`;
      $("final-text").textContent = game.won
        ? `${turns()}번 만에 맞혔습니다. 6색 4핀이라면 미니맥스 전략은 어떤 코드든 5번 이내에 맞힙니다. 더 어려운 코드를 찾아보세요!`
        : "기회 안에 맞히지 못했어요. 대단한 코드입니다!";
      $("next").textContent = "새 코드 숨기기 →";
    } else {
      const k = stars();
      const pts = game.won ? settings.rows - turns() + 1 : 0;
      $("final-title").innerHTML = game.won
        ? `${secretPegs} <span class="cb-stars" aria-label="별 ${k}개">${"★".repeat(k)}${"☆".repeat(3 - k)}</span>`
        : `${secretPegs} 아쉬워요!`;
      $("final-text").textContent = game.won
        ? `${turns()}번 만에 성공 · ${formatTime(elapsed())} · 토너먼트 점수 ${pts}점(남은 기회 + 1)${game.hints ? ` · 힌트 ${game.hints}번 사용` : ""}`
        : `정답은 위의 코드였습니다. 다음에는 남은 후보 수를 보며 추리해 보세요.`;
      $("next").textContent = "새 코드 →";
    }
  }

  function renderSide() {
    const side = $("side");
    const showInfo = !duel && (settings.assist || settings.mode === "ai" || game.over);
    if (!showInfo) {
      $("side-title").textContent = "힌트 읽는 법";
      side.innerHTML = `<ul class="cb-tips"><li>검정 0·흰 0 → 그 추측의 색은 모두 코드에 없습니다.</li><li>검정+흰의 합 = 코드와 추측에 함께 들어 있는 색 핀 수.</li><li>한 번에 한 칸만 바꿔 보면 어느 자리가 맞는지 좁힐 수 있습니다.</li></ul>
        <p class="cb-muted">설정에서 ‘추리 도우미’를 켜면 남은 후보 수와 정보량을 볼 수 있습니다.</p>`;
      return;
    }
    $("side-title").textContent = "후보는 몇 개 남았을까?";
    const total = universe.length;
    const lines = [{ label: "처음", n: total }, ...game.history.map((h, i) => ({ label: `${i + 1}번째 후`, n: h.after }))];
    const bars = lines.map(({ label, n }) => {
      const w = n > 0 ? Math.max(2, (Math.log(n + 1) / Math.log(total + 1)) * 100) : 0;
      return `<div class="cb-bar"><span>${label}</span><i style="width:${w}%"></i><b>${n.toLocaleString()}</b></div>`;
    }).join("");
    let extra = "";
    if (!game.over && game.candidates.length <= 12) {
      extra = `<p class="cb-muted">남은 후보 ${game.candidates.length}개:</p><div class="cb-cands">${game.candidates.map((c) => `<span class="cb-pegs is-small">${c.map((x) => pegHtml(x, { size: "is-small", label: false })).join("")}</span>`).join("")}</div>`;
    }
    const last = game.history.at(-1);
    let split = "";
    if (last && game.history.length && settings.mode === "ai") {
      split = `<p class="cb-muted">컴퓨터는 매번 ‘어떤 피드백이 나와도 남는 후보가 가장 적은’ 추측을 고릅니다(미니맥스).</p>`;
    }
    side.innerHTML = `<p class="cb-muted">막대 길이는 로그 눈금입니다. 추측 하나로 얻는 정보 = log₂(이전 후보 ÷ 이후 후보) 비트.</p><div class="cb-bars">${bars}</div>${extra}${split}`;
  }

  function renderScoreboard() {
    const box = $("scoreboard");
    box.hidden = !duel;
    if (!duel) return;
    box.innerHTML = `<h3>대결 점수</h3><div class="cb-score-cards">${[0, 1].map(p => `<div class="cb-score-card"><span>${esc(settings.names[p])}</span><strong>${duel.scores[p]}</strong></div>`).join("")}</div><p class="cb-muted">각자 출제 후 번갈아 추측 · 라운드 승리 1점</p>${duel.games.map((g,p)=>`<h4>${esc(settings.names[p])}의 추리</h4>${g.history.map((h,i)=>`<p>${i+1}. <span class="cb-pegs">${h.code.map(c=>pegHtml(c,{size:"is-small"})).join("")}</span> 검정 ${h.fb.black} · 흰 ${h.fb.white}</p>`).join("")}${duel.done?`<p>정답 <span class="cb-pegs">${g.secret.map(c=>pegHtml(c,{size:"is-small"})).join("")}</span></p>`:""}`).join("")}`;
  }

  function update() {
    renderStats();
    renderBoard();
    renderInput();
    $("status").innerHTML = statusText();
    renderFinal();
    renderSide();
    renderScoreboard();
  }

  // ---------- 입력 ----------
  function placeColor(color) {
    if (screen === "secret") {
      secretDraft[secretCursor] = color;
      secretCursor = nextEmpty(secretDraft, secretCursor);
      renderSecret();
      return;
    }
    if (!game || game.over || settings.mode === "ai") return;
    game.current[game.cursor] = color;
    game.cursor = nextEmpty(game.current, game.cursor);
    game.note = "";
    update();
  }

  function nextEmpty(code, from) {
    for (let k = 1; k <= code.length; k += 1) {
      const i = (from + k) % code.length;
      if (code[i] === null) return i;
    }
    return Math.min(from + 1, code.length - 1);
  }

  function backspace() {
    if (screen === "secret") {
      let i = secretDraft[secretCursor] !== null ? secretCursor : secretCursor - 1;
      if (i < 0) return;
      secretDraft[i] = null;
      secretCursor = i;
      renderSecret();
      return;
    }
    if (!game || game.over || settings.mode === "ai") return;
    const i = game.current[game.cursor] !== null ? game.cursor : game.cursor - 1;
    if (i < 0) return;
    game.current[i] = null;
    game.cursor = i;
    update();
  }

  function submit() {
    if (!game || game.over || settings.mode === "ai") return;
    if (game.current.some((c) => c === null)) return;
    if (!settings.dup && new Set(game.current).size < settings.pegs) { game.note = "같은 색을 두 번 쓸 수 없는 설정입니다."; update(); return; }
    const code = game.current.slice();
    const consistent = isConsistent(code, game.history);
    makeGuess(code);
    game.current = Array(settings.pegs).fill(null);
    game.cursor = 0;
    game.note = "";
    if (duel) advanceDuel();
    update();
    if (!duel && !game.over && settings.assist && !consistent) {
      $("status").innerHTML = `참고: 방금 추측은 앞선 힌트와 <b>모순</b>이라 정답일 수 없었어요. 그래도 정보는 얻었습니다(${statusText()})`;
    }
  }

  function aiStep() {
    if (!game || game.over) return;
    let code;
    let note;
    if (!turns() && settings.dup && settings.pegs >= 4) {
      // 첫 추측: AABB 꼴(6색 4핀에서 커누스의 1122)
      code = Array.from({ length: settings.pegs }, (_, i) => (i < settings.pegs / 2 ? 0 : 1));
      const worst = partition(game.candidates, code)[0].count;
      note = `첫 추측은 AABB 꼴입니다. 최악의 경우에도 후보가 ${worst.toLocaleString()}개로 줄어듭니다.`;
    } else {
      const pick = bestGuess(game.candidates, universe);
      code = pick.code;
      note = `후보 ${game.candidates.length.toLocaleString()}개 → 최악의 경우 ${pick.worst.toLocaleString()}개만 남는 추측${pick.isCandidate ? "(정답일 수도 있는 후보)" : "(후보 밖이지만 더 잘 가르는 추측)"}.`;
    }
    makeGuess(code);
    update();
    if (!game.over) $("status").innerHTML = `${note} 결과: 검정 ${game.history.at(-1).fb.black} · 흰 ${game.history.at(-1).fb.white}.`;
  }

  function onKey(event) {
    if (!root.isConnected || screen === "setup") return;
    if (event.target.closest?.("input, select, textarea")) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const n = Number(event.key);
    if (Number.isInteger(n) && n >= 1 && n <= settings.colors) {
      placeColor(n - 1);
      event.preventDefault();
    } else if (event.key === "Backspace") {
      backspace();
      event.preventDefault();
    } else if (event.key === "Enter" && screen === "play" && !event.target.closest?.("button")) {
      submit();
      event.preventDefault();
    }
  }

  // ---------- 이벤트 ----------
  root.querySelectorAll('input[name="cb-mode"], [data-cb="colors"], [data-cb="pegs"], [data-cb="dup"]').forEach((el) => el.addEventListener("change", updateSetup));
  $("start").addEventListener("click", startMatch);

  $("secret-palette").addEventListener("click", (e) => {
    const b = e.target.closest("[data-color]");
    if (b) placeColor(Number(b.dataset.color));
  });
  $("secret-slots").addEventListener("click", (e) => {
    const b = e.target.closest("[data-slot]");
    if (!b) return;
    secretCursor = Number(b.dataset.slot);
    renderSecret();
  });
  $("secret-clear").addEventListener("click", () => {
    secretDraft = Array(settings.pegs).fill(null);
    secretCursor = 0;
    renderSecret();
  });
  $("secret-random").addEventListener("click", () => {
    secretDraft = randomCode(settings.colors, settings.pegs, settings.dup);
    secretCursor = 0;
    secretHidden = settings.mode === "duel";
    renderSecret();
  });
  $("secret-peek").addEventListener("click", () => {
    secretHidden = !secretHidden;
    renderSecret();
  });
  $("secret-ok").addEventListener("click", () => {
    if (secretDraft.some((c) => c === null)) return;
    if (!settings.dup && new Set(secretDraft).size < settings.pegs) return;
    if (!duel) { beginGame(secretDraft.slice(), true); return; }
    duel.secrets[maker()] = secretDraft.slice();
    if (duel.secrets.some(s => s === null)) { openSecret(true); return; }
    duel.turn = duel.index % 2;
    beginGame(duel.secrets[1 - duel.turn].slice(), true);
    duel.games[duel.turn] = game;
    duel.games[1 - duel.turn] = { ...game, secret: duel.secrets[duel.turn].slice(), history: [], current: Array(settings.pegs).fill(null) };
    update();
  });

  $("palette").addEventListener("click", (e) => {
    const b = e.target.closest("[data-color]");
    if (b) placeColor(Number(b.dataset.color));
  });
  $("slots").addEventListener("click", (e) => {
    const b = e.target.closest("[data-slot]");
    if (!b || !game) return;
    game.cursor = Number(b.dataset.slot);
    update();
  });
  $("clear").addEventListener("click", () => {
    game.current = Array(settings.pegs).fill(null);
    game.cursor = 0;
    update();
  });
  $("submit").addEventListener("click", submit);
  $("hint").addEventListener("click", () => {
    if (!game || game.over) return;
    const pick = game.candidates.length > 1 ? bestGuess(game.candidates, game.candidates) : { code: game.candidates[0], worst: 1 };
    if (!pick?.code) return;
    game.hints += 1;
    game.current = pick.code.slice();
    game.cursor = 0;
    game.note = `힌트: 남은 후보 중 하나를 넣었어요. 이 추측은 어떤 피드백이 나와도 후보를 최대 <b>${pick.worst}개</b>로 줄입니다.`;
    update();
  });
  $("giveup").addEventListener("click", () => {
    if (!game || game.over || duel) return;
    game.note = "";
    finish(false);
    update();
  });
  $("ai-step").addEventListener("click", aiStep);
  $("ai-auto").addEventListener("click", () => {
    if (autoTimer) {
      clearInterval(autoTimer);
      autoTimer = null;
    } else {
      aiStep();
      if (!game.over) autoTimer = setInterval(() => { aiStep(); if (game.over) { clearInterval(autoTimer); autoTimer = null; renderInput(); } }, 900);
    }
    renderInput();
  });
  $("next").addEventListener("click", () => {
    if (duel) {
      if (duel.log.length >= duel.total) duel = newDuel();
      else { duel.index += 1; duel.secrets = [null, null]; duel.games = []; duel.done = false; duel.turn = duel.index % 2; }
    }
    nextGame(false);
  });
  $("restart").addEventListener("click", () => showScreen("setup"));
  root.querySelector(".game-nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-nav]");
    if (!button) return;
    stopTimers();
    if (button.dataset.nav === "setup") showScreen("setup");
    else if (button.dataset.nav === "playground") backToCatalog?.();
    else goHome?.();
  });
  document.addEventListener("keydown", onKey);

  updateSetup();
  showScreen("setup", false);

  return () => {
    stopTimers();
    document.removeEventListener("keydown", onKey);
  };
}
