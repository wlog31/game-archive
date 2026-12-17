import { practice, report } from "../../runtime.js";
import {
  AXES, RANGES, RECOMMENDED_ROWS, allPoints, bestGuess, distinct, fbLabel, filterCandidates, formatPoint, inRange, infoLowerBound,
  isConsistent, meaning, outcomes, pointKey, randomPoint, score, totalPoints
} from "./engine.js";

export const meta = {
  id: "coord-baseball",
  category: 'duel',
  type: "games",
  title: "좌표 야구",
  summary: "숨겨진 점의 좌표를 스트라이크·볼·아웃 판정만으로 추리하는 숫자 야구. 평면 (x, y)와 공간 (x, y, z)에서 남은 후보 점을 그래프로 보며 맞힙니다.",
  mark: "⚾",
  hash: "#coord-baseball",
  stylesheet: "./games/items/coord-baseball/style.css"
};

const DIM_LABEL = { 2: "평면 (x, y)", 3: "공간 (x, y, z)" };
const COLORS = { hr: "#f4c74f", strike: "#c5ef76", ball: "#8fd0ee", out: "#8b98ab", cand: "#e9a3c9" };

const formatTime = (ms) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
const bits = (before, after) => (after > 0 ? Math.log2(before / after) : 0);
const kind = (fb, dim) => (fb.s === dim ? "hr" : fb.s > 0 ? "strike" : fb.b > 0 ? "ball" : "out");
const num = (v) => (v < 0 ? `−${-v}` : String(v));

function fbPills(fb, dim) {
  if (fb.s === dim) return '<span class="xb-pill is-hr">홈런</span>';
  if (fb.s + fb.b === 0) return '<span class="xb-pill is-out">아웃</span>';
  return `${fb.s ? `<span class="xb-pill is-strike">${fb.s}S</span>` : ""}${fb.b ? `<span class="xb-pill is-ball">${fb.b}B</span>` : ""}`;
}

export function render() {
  return `
    <section class="coord-baseball playground-content-page is-active" aria-labelledby="coordBaseballTitle">
      <header class="xb-header">
        <div><p class="eyebrow">Coordinate Deduction</p><strong class="xb-brand">좌표 야구</strong></div>
        <nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">놀이터</button></nav>
      </header>

      <div data-screen="setup">
        <section class="xb-intro">
          <p class="eyebrow">스트라이크로 좌표를 잡아라</p>
          <h1 id="coordBaseballTitle">좌표 <span>야구</span></h1>
          <p>컴퓨터가 성분이 모두 다른 점 하나를 숨깁니다. 점을 부르면 <b>스트라이크</b>(같은 축의 값이 일치), <b>볼</b>(값은 있지만 다른 축), <b>아웃</b>(일치하는 값 없음)으로 판정합니다. 판정을 모아 정해진 기회 안에 점을 맞혀 보세요.</p>
        </section>

        <section class="xb-panel xb-setup">
          <h2>게임 설정</h2>
          <div class="xb-fields">
            <label>좌표 공간<select data-xb="dim"><option value="2" selected>평면 (x, y)</option><option value="3">공간 (x, y, z)</option></select></label>
            <label>성분 범위<select data-xb="range">${Object.entries(RANGES).map(([k, r]) => `<option value="${k}" ${k === "0-9" ? "selected" : ""}>${r.label}</option>`).join("")}</select></label>
            <label>추측 기회<select data-xb="rows">${[6, 7, 8, 9, 10, 11, 12, 13, 15].map((n) => `<option value="${n}" ${n === 8 ? "selected" : ""}>${n}번</option>`).join("")}</select></label>
          </div>
          <label class="xb-check"><input type="checkbox" data-xb="assist" checked> 추리 도우미: 남은 후보 점 표시, 판정의 기하적 의미, 모순 알림</label>
          <p class="xb-muted" data-xb="space"></p>
          <button class="primary" data-xb="start" type="button">게임 시작 →</button>
        </section>
      </div>

      <section data-screen="play" hidden>
        <div class="xb-stats" data-xb="stats"></div>
        <div class="xb-layout">
          <section class="xb-panel xb-board-panel">
            <p class="xb-status" data-xb="status" role="status" aria-live="polite"></p>
            <div class="xb-view" data-xb="view"></div>
            <div class="xb-view-tools" data-xb="view-tools" hidden>
              <span class="xb-muted">드래그해서 돌려 보세요</span>
              <button class="secondary small-button" type="button" data-view="front">정면</button>
              <button class="secondary small-button" type="button" data-view="top">위에서</button>
              <button class="secondary small-button" type="button" data-view="iso">비스듬히</button>
            </div>
            <form class="xb-input" data-xb="form" autocomplete="off">
              <div class="xb-comps" data-xb="comps"></div>
              <p class="xb-warn" data-xb="error" hidden></p>
              <div class="xb-actions">
                <button class="secondary" data-xb="hint" type="button">힌트</button>
                <button class="secondary" data-xb="giveup" type="button">포기</button>
                <button class="primary" data-xb="submit" type="submit">추측 확인</button>
              </div>
            </form>
            <div class="xb-result" data-xb="final" hidden>
              <h3 data-xb="final-title"></h3>
              <p data-xb="final-text"></p>
              <div class="xb-actions">
                <button class="primary" data-xb="next" type="button">같은 설정으로 다시 →</button>
                <button class="secondary" data-xb="restart" type="button">설정 바꾸기</button>
              </div>
            </div>
            <ol class="xb-history" data-xb="history"></ol>
          </section>
          <aside class="xb-panel xb-side">
            <p class="eyebrow">추리 노트</p>
            <h2 data-xb="side-title">후보 점은 몇 개 남았을까?</h2>
            <div data-xb="side"></div>
          </aside>
        </div>
      </section>

      <details class="xb-rules">
        <summary>게임 규칙과 수학 이야기</summary>
        <ul>
          <li><b>숨긴 점</b> 평면에서는 (x, y), 공간에서는 (x, y, z). 숫자 야구처럼 한 점의 성분은 모두 서로 다릅니다(예: (3, 3)은 없음). 추측하는 점도 성분이 모두 달라야 합니다.</li>
          <li><b>스트라이크</b> 같은 축의 성분 값이 일치한 개수. <b>볼</b> 그 값이 숨긴 점에 있지만 다른 축에 있는 개수. 둘 다 0이면 <b>아웃</b>, 모든 성분이 스트라이크면 <b>홈런</b>(정답)입니다. 부호도 값의 일부라서 −3과 3은 다른 값입니다.</li>
          <li><b>예시</b> 숨긴 점이 (3, 7)일 때 (3, 1)은 1S, (7, 1)은 1B, (7, 3)은 2B, (1, 2)는 아웃입니다.</li>
          <li><b>볼은 대칭이동</b> 성분을 맞바꾸는 것은 축을 맞바꾸는 것과 같습니다. 평면에서 2B가 나오면 정답은 그 점을 <b>직선 y = x에 대칭이동한 점</b>입니다.</li>
          <li><b>공간의 볼</b> 1S 2B는 두 성분이 맞바뀐 것이므로 평면 x = y, y = z, z = x 중 하나에 대한 대칭이동입니다. 0S 3B는 세 성분이 순환한 것이므로 <b>직선 x = y = z를 축으로 120°·240° 회전</b>한 점입니다.</li>
          <li><b>스트라이크는 직선과 평면</b> 평면에서 1S는 정답이 그 점을 지나는 가로줄이나 세로줄 위에 있다는 뜻입니다. 공간에서 2S는 좌표축에 평행한 직선, 1S는 좌표평면에 평행한 평면입니다.</li>
          <li><b>경우의 수</b> 0~9에서 고르면 평면은 ₁₀P₂ = 90개, 공간은 ₁₀P₃ = 720개의 점이 가능합니다. 공간 0~9는 세 자리 숫자 야구와 정확히 같은 문제입니다. 판정은 평면 5가지, 공간 9가지이므로 정보 이론으로 본 최소 추측 수는 log₅ 90, log₉ 720을 올림한 3번입니다. 하지만 대부분의 추측이 아웃으로 몰려 판정이 고르게 나뉘지 않기 때문에, 미니맥스 전략으로도 평균 5번(최대 평면 6번, 공간 7번)이 필요합니다. 평면이 공간보다 결코 쉽지 않은 이유입니다.</li>
          <li><b>정보량</b> 후보가 N개에서 M개로 줄면 log₂(N/M) 비트를 얻은 것입니다. 힌트는 “어떤 판정이 나와도 남는 후보가 가장 적은” 점을 고릅니다(미니맥스).</li>
        </ul>
      </details>
    </section>
  `;
}

export function mount(root, { backToCatalog } = {}) {
  const $ = (name) => root.querySelector(`[data-xb="${name}"]`);
  let settings = { dim: 2, range: "0-9", lo: 0, hi: 9, rows: 8, assist: true };
  let universe = [];
  let game = null; // { secret, history, candidates, current, over, won, hints, note, startedAt, endedAt }
  let clock = null;
  let view = { yaw: -0.65, pitch: 0.42 };
  let canvas = null;
  let drag = null;
  let rowsTouched = false;

  const showHelp = () => practice(root) && settings.assist;

  function showScreen(name, scroll = true) {
    root.querySelectorAll("[data-screen]").forEach((el) => { el.hidden = el.dataset.screen !== name; });
    root.querySelector('[data-nav="setup"]').hidden = name === "setup";
    if (name !== "play") stopClock();
    if (scroll) root.scrollIntoView({ block: "start" });
  }

  function stopClock() {
    clearInterval(clock);
    clock = null;
  }

  // ---------- 설정 ----------
  function readSettings() {
    const dim = Number($("dim").value);
    const range = $("range").value;
    return { dim, range, lo: RANGES[range].lo, hi: RANGES[range].hi, rows: Number($("rows").value), assist: $("assist").checked };
  }

  function updateSetup(event) {
    if (event?.target === $("rows")) rowsTouched = true;
    if ((event?.target === $("dim") || event?.target === $("range")) && !rowsTouched) $("rows").value = String(RECOMMENDED_ROWS[$("dim").value][$("range").value]);
    const s = readSettings();
    const n = s.hi - s.lo + 1;
    const total = totalPoints(s.dim, s.lo, s.hi);
    $("space").innerHTML = `가능한 점: <sub>${n}</sub>P<sub>${s.dim}</sub> = <b>${total.toLocaleString()}개</b> · 판정 ${outcomes(s.dim).length}가지 · 정보 이론의 하한 ${infoLowerBound(s.dim, s.lo, s.hi)}번 · 권장 기회 <b>${RECOMMENDED_ROWS[s.dim][s.range]}번</b>`;
  }

  function startGame(scroll = true) {
    settings = readSettings();
    universe = allPoints(settings.dim, settings.lo, settings.hi);
    stopClock();
    game = {
      secret: randomPoint(settings.dim, settings.lo, settings.hi),
      history: [],
      candidates: universe,
      current: Array(settings.dim).fill(""),
      over: false,
      won: false,
      hints: 0,
      note: "",
      startedAt: Date.now(),
      endedAt: null
    };
    clock = setInterval(renderStats, 1000);
    buildComps();
    buildView();
    showScreen("play", scroll);
    update();
  }

  // ---------- 입력 ----------
  function buildComps() {
    $("comps").innerHTML = AXES.slice(0, settings.dim).map((axis, i) => `
      <div class="xb-comp">
        <span class="xb-axis">${axis}</span>
        <button class="secondary" type="button" data-step="${i}" data-delta="-1" aria-label="${axis} 값 1 줄이기">−</button>
        <input type="number" inputmode="numeric" data-comp="${i}" min="${settings.lo}" max="${settings.hi}" step="1" aria-label="${axis} 성분">
        <button class="secondary" type="button" data-step="${i}" data-delta="1" aria-label="${axis} 값 1 늘리기">+</button>
      </div>`).join('<span class="xb-comma">,</span>');
    $("comps").insertAdjacentHTML("afterbegin", '<span class="xb-paren">(</span>');
    $("comps").insertAdjacentHTML("beforeend", '<span class="xb-paren">)</span>');
  }

  function syncInputs() {
    root.querySelectorAll("[data-comp]").forEach((el) => { el.value = game.current[Number(el.dataset.comp)]; });
  }

  function readCurrent() {
    return game.current.map((v) => (v === "" || v === null ? NaN : Number(v)));
  }

  function inputError(p) {
    if (p.some((v) => !Number.isInteger(v))) return "";
    if (!inRange(p, settings.lo, settings.hi)) return `성분은 ${num(settings.lo)} 이상 ${num(settings.hi)} 이하의 정수여야 합니다.`;
    if (!distinct(p)) return "성분은 모두 서로 달라야 합니다(숫자 야구처럼 같은 값을 두 번 쓸 수 없어요).";
    if (game.history.some((h) => pointKey(h.guess) === pointKey(p))) return "이미 불렀던 점입니다.";
    return "";
  }

  function setCurrent(p) {
    if (!game || game.over) return;
    game.current = p.map(String);
    game.note = "";
    syncInputs();
    update();
  }

  function submit() {
    if (!game || game.over) return;
    const p = readCurrent();
    if (p.some((v) => !Number.isInteger(v)) || inputError(p)) return;
    const fb = score(game.secret, p);
    const before = game.candidates.length;
    const consistent = isConsistent(p, game.history);
    game.candidates = filterCandidates(game.candidates, p, fb);
    game.history.push({ guess: p, fb, before, after: game.candidates.length, consistent });
    game.current = Array(settings.dim).fill("");
    game.note = !consistent && showHelp() && fb.s !== settings.dim ? "참고: 방금 부른 점은 앞선 판정과 <b>모순</b>이라 정답일 수 없었어요. 그래도 정보는 얻었습니다." : "";
    if (fb.s === settings.dim) finish(true);
    else if (game.history.length >= settings.rows) finish(false);
    syncInputs();
    update();
    if (!game.over) root.querySelector('[data-comp="0"]')?.focus();
  }

  function finish(won) {
    game.over = true;
    game.won = won;
    game.endedAt = Date.now();
    stopClock();
    report(root, won ? "win" : "loss", game.history.length);
  }

  // ---------- 화면 ----------
  const turns = () => game.history.length;
  const elapsed = () => (game.endedAt ?? Date.now()) - game.startedAt;

  function renderStats() {
    if (!game) return;
    const items = [
      ["공간", DIM_LABEL[settings.dim]],
      ["추측", `${turns()} / ${settings.rows}`],
      ["남은 기회", `${settings.rows - turns()}`],
      ...(showHelp() ? [["남은 후보", game.candidates.length.toLocaleString()]] : []),
      ["시간", formatTime(elapsed())]
    ];
    $("stats").innerHTML = items.map(([label, value]) => `<div class="xb-stat"><span>${label}</span><strong>${value}</strong></div>`).join("");
  }

  function statusText() {
    if (game.note) return game.note;
    if (game.over) return game.won ? `<b>${turns()}번</b> 만에 숨긴 점 ${formatPoint(game.secret)}을 맞혔습니다. 홈런!` : `기회를 모두 썼습니다. 숨긴 점은 <b>${formatPoint(game.secret)}</b>였어요.`;
    const pick = settings.dim === 2 ? "값을 넣거나 그래프의 격자점을 눌러" : "값을 넣고";
    if (!turns()) return `성분이 모두 다른 점을 부르세요. ${pick} ‘추측 확인’을 누르면 판정이 나옵니다.`;
    const last = game.history.at(-1);
    return `${formatPoint(last.guess)} → <b>${fbLabel(last.fb, settings.dim)}</b>. 남은 기회 <b>${settings.rows - turns()}번</b>.`;
  }

  function renderInput() {
    $("form").hidden = game.over;
    const p = readCurrent();
    const error = inputError(p);
    $("error").hidden = !error;
    $("error").textContent = error;
    $("submit").disabled = p.some((v) => !Number.isInteger(v)) || Boolean(error);
    $("hint").textContent = game.hints ? `힌트 (${game.hints})` : "힌트";
  }

  function renderHistory() {
    const help = showHelp();
    $("history").innerHTML = game.history.map((h, i) => `
      <li class="xb-hrow is-${kind(h.fb, settings.dim)}">
        <span class="xb-num">${i + 1}</span>
        <span class="xb-point">${formatPoint(h.guess)}</span>
        <span class="xb-fb">${fbPills(h.fb, settings.dim)}</span>
        ${help ? `<span class="xb-meaning">${meaning(h.fb, settings.dim)} <small>후보 ${h.before.toLocaleString()} → <b>${h.after.toLocaleString()}</b></small>${h.consistent ? "" : ' <em class="xb-tag">모순</em>'}</span>` : ""}
      </li>`).reverse().join("");
  }

  function stars() {
    const rec = RECOMMENDED_ROWS[settings.dim][settings.range];
    if (turns() <= rec - 3) return 3;
    if (turns() <= rec - 1) return 2;
    return 1;
  }

  function renderFinal() {
    $("final").hidden = !game.over;
    if (!game.over) return;
    if (game.won) {
      const k = stars();
      $("final-title").innerHTML = `${formatPoint(game.secret)} 홈런! <span class="xb-stars" aria-label="별 ${k}개">${"★".repeat(k)}${"☆".repeat(3 - k)}</span>`;
      $("final-text").textContent = `${turns()}번 만에 성공 · ${formatTime(elapsed())}${game.hints ? ` · 힌트 ${game.hints}번 사용` : ""}`;
    } else {
      $("final-title").textContent = `아쉬워요! 정답은 ${formatPoint(game.secret)}`;
      $("final-text").textContent = "판정을 대칭이동·회전으로 읽으면 후보를 빠르게 줄일 수 있어요.";
    }
  }

  function renderSide() {
    const side = $("side");
    if (!settings.assist) {
      $("side-title").textContent = "판정 읽는 법";
      side.innerHTML = `<ul class="xb-tips"><li>아웃이면 부른 값들은 어느 축에도 없습니다.</li><li>S + B = 부른 점과 숨긴 점에 함께 있는 값의 개수.</li><li>${settings.dim === 2 ? "2B는 y = x 대칭, 1S는 같은 가로줄·세로줄입니다." : "0S 3B는 x = y = z 축 회전, 1S 2B는 대칭이동입니다."}</li></ul>`;
      return;
    }
    $("side-title").textContent = "후보 점은 몇 개 남았을까?";
    const total = universe.length;
    const lines = [{ label: "처음", n: total }, ...game.history.map((h, i) => ({ label: `${i + 1}번째 후`, n: h.after }))];
    const bars = lines.map(({ label, n }) => {
      const w = n > 0 ? Math.max(2, (Math.log(n + 1) / Math.log(total + 1)) * 100) : 0;
      return `<div class="xb-bar"><span>${label}</span><i style="width:${w}%"></i><b>${n.toLocaleString()}</b></div>`;
    }).join("");
    const got = bits(total, game.candidates.length || 1);
    let extra = "";
    if (!game.over && game.candidates.length <= 12) {
      extra = `<p class="xb-muted">남은 후보 ${game.candidates.length}개(누르면 입력):</p><div class="xb-cands">${game.candidates.map((c) => `<button type="button" class="xb-cand" data-fill="${pointKey(c)}">${formatPoint(c)}</button>`).join("")}</div>`;
    }
    side.innerHTML = `<p class="xb-muted">얻은 정보 <b>${got.toFixed(1)}</b> / ${Math.log2(total).toFixed(1)}비트 · 막대는 로그 눈금</p><div class="xb-bars">${bars}</div>${extra}
      <div class="xb-legend"><span><i style="--c:${COLORS.cand}"></i>남은 후보</span><span><i style="--c:${COLORS.strike}"></i>스트라이크</span><span><i style="--c:${COLORS.ball}"></i>볼만</span><span><i style="--c:${COLORS.out}"></i>아웃</span></div>`;
  }

  // ---------- 그래프 ----------
  function buildView() {
    $("view-tools").hidden = settings.dim !== 3;
    if (settings.dim === 2) {
      canvas = null;
      $("view").innerHTML = "";
      return;
    }
    $("view").innerHTML = '<canvas class="xb-canvas" aria-label="공간 좌표 격자와 부른 점"></canvas>';
    canvas = $("view").querySelector("canvas");
    canvas.addEventListener("pointerdown", (e) => {
      drag = { x: e.clientX, y: e.clientY, yaw: view.yaw, pitch: view.pitch, moved: false };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
      view.yaw = drag.yaw - dx * 0.01;
      view.pitch = Math.max(-0.2, Math.min(Math.PI / 2, drag.pitch + dy * 0.01));
      draw3d();
    });
    canvas.addEventListener("pointerup", (e) => {
      if (drag && !drag.moved) pick3d(e);
      drag = null;
    });
    canvas.addEventListener("pointercancel", () => { drag = null; });
  }

  function render2d() {
    const { lo, hi } = settings;
    const n = hi - lo + 1;
    const c = Math.min(34, Math.floor(560 / n));
    const pad = 30;
    const size = pad * 2 + (n - 1) * c;
    const X = (v) => pad + (v - lo) * c;
    const Y = (v) => pad + (hi - v) * c;
    const parts = [];
    for (let v = lo; v <= hi; v += 1) {
      parts.push(`<line class="xb-grid" x1="${X(v)}" y1="${Y(lo)}" x2="${X(v)}" y2="${Y(hi)}"/><line class="xb-grid" x1="${X(lo)}" y1="${Y(v)}" x2="${X(hi)}" y2="${Y(v)}"/>`);
      parts.push(`<text class="xb-tick" x="${X(v)}" y="${Y(lo) + 19}" text-anchor="middle">${num(v)}</text><text class="xb-tick" x="${X(lo) - 12}" y="${Y(v) + 4}" text-anchor="middle">${num(v)}</text>`);
    }
    const ax = lo <= 0 && hi >= 0 ? 0 : lo;
    parts.push(`<line class="xb-axisline" x1="${X(lo)}" y1="${Y(ax)}" x2="${X(hi)}" y2="${Y(ax)}"/><line class="xb-axisline" x1="${X(ax)}" y1="${Y(lo)}" x2="${X(ax)}" y2="${Y(hi)}"/>`);
    parts.push(`<text class="xb-axis-label" x="${X(hi) + 14}" y="${Y(ax) + 4}">x</text><text class="xb-axis-label" x="${X(ax) - 4}" y="${Y(hi) - 14}">y</text>`);
    parts.push(`<line class="xb-diag" x1="${X(lo)}" y1="${Y(lo)}" x2="${X(hi)}" y2="${Y(hi)}"/><text class="xb-diag-label" x="${X(hi) - 4}" y="${Y(hi) - 8}" text-anchor="end">y = x</text>`);
    // 클릭할 수 있는 격자점(y = x 위의 점은 성분이 같아서 제외)
    for (let x = lo; x <= hi; x += 1) {
      for (let y = lo; y <= hi; y += 1) {
        parts.push(x === y
          ? `<circle class="xb-dot is-off" cx="${X(x)}" cy="${Y(y)}" r="1.6"/>`
          : `<circle class="xb-dot" data-pt="${x},${y}" cx="${X(x)}" cy="${Y(y)}" r="${c * 0.42}"><title>(${num(x)}, ${num(y)})</title></circle>`);
      }
    }
    if (showHelp() && !game.over) {
      parts.push(`<g class="xb-cands-layer" data-aux>${game.candidates.map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="${Math.max(2.5, c * 0.13)}" fill="${COLORS.cand}"/>`).join("")}</g>`);
    }
    game.history.forEach((h, i) => {
      const [x, y] = h.guess;
      const last = i === game.history.length - 1;
      parts.push(`<g class="xb-mark ${last ? "is-last" : ""}"><circle cx="${X(x)}" cy="${Y(y)}" r="${c * 0.36}" fill="${COLORS[kind(h.fb, 2)]}"/><text x="${X(x)}" y="${Y(y) + 4}" text-anchor="middle">${i + 1}</text></g>`);
    });
    const p = readCurrent();
    if (!game.over && p.every(Number.isInteger) && inRange(p, lo, hi)) parts.push(`<circle class="xb-preview" cx="${X(p[0])}" cy="${Y(p[1])}" r="${c * 0.45}"/>`);
    if (game.over) parts.push(`<text class="xb-secret" x="${X(game.secret[0])}" y="${Y(game.secret[1]) + 7}" text-anchor="middle">★</text>`);
    $("view").innerHTML = `<svg class="xb-svg" viewBox="0 0 ${size + 12} ${size + 6}" role="img" aria-label="좌표평면 격자">${parts.join("")}</svg>`;
  }

  // 공간: z축이 위로 향하는 정사영. yaw는 z축 둘레 회전, pitch는 내려다보는 각.
  function projector() {
    const { lo, hi } = settings;
    const mid = (lo + hi) / 2;
    const half = (hi - lo) / 2 || 1;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const scale = Math.min(w, h) * 0.3;
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    return ([x, y, z]) => {
      const a = (x - mid) / half, b = (y - mid) / half, c = (z - mid) / half;
      const x1 = a * cy - b * sy;
      const y1 = a * sy + b * cy;
      const up = c * cp + y1 * sp;
      const depth = y1 * cp - c * sp;
      return { x: w / 2 + x1 * scale, y: h / 2 - up * scale, depth };
    };
  }

  function draw3d() {
    if (!canvas || !game) return;
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    const P = projector();
    const { lo, hi } = settings;
    const line = (a, b, color, width = 1, dash = []) => {
      const p = P(a), q = P(b);
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      ctx.setLineDash([]);
    };
    const label = (pt, text, color, font = "12px sans-serif") => {
      const p = P(pt);
      ctx.fillStyle = color; ctx.font = font; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(text, p.x, p.y);
    };
    // 바닥 격자(z = lo)
    for (let v = lo; v <= hi; v += 1) {
      line([v, lo, lo], [v, hi, lo], "rgba(120,150,180,.16)");
      line([lo, v, lo], [hi, v, lo], "rgba(120,150,180,.16)");
    }
    // 상자 모서리
    const corners = [lo, hi];
    for (const a of corners) for (const b of corners) {
      line([lo, a, b], [hi, a, b], "rgba(150,175,205,.35)");
      line([a, lo, b], [a, hi, b], "rgba(150,175,205,.35)");
      line([a, b, lo], [a, b, hi], "rgba(150,175,205,.35)");
    }
    // 좌표축(원점 모서리에서 출발)과 눈금
    const ext = (hi - lo) * 0.12;
    line([lo, lo, lo], [hi + ext, lo, lo], "#c5d4e6", 2);
    line([lo, lo, lo], [lo, hi + ext, lo], "#c5d4e6", 2);
    line([lo, lo, lo], [lo, lo, hi + ext], "#c5d4e6", 2);
    label([hi + ext * 1.6, lo, lo], "x", "#e6edf7", "bold 15px sans-serif");
    label([lo, hi + ext * 1.6, lo], "y", "#e6edf7", "bold 15px sans-serif");
    label([lo, lo, hi + ext * 1.6], "z", "#e6edf7", "bold 15px sans-serif");
    const step = hi - lo > 10 ? 3 : 1;
    for (let v = lo; v <= hi; v += step) {
      const off = (hi - lo) * 0.07;
      label([v, lo - off, lo - off], num(v), "#8fa3bb", "10px sans-serif");
      label([lo - off, v, lo - off], num(v), "#8fa3bb", "10px sans-serif");
      label([lo - off, lo - off, v], num(v), "#8fa3bb", "10px sans-serif");
    }
    // 직선 x = y = z
    line([lo, lo, lo], [hi, hi, hi], "rgba(244,199,79,.55)", 1.5, [6, 5]);
    label([hi + ext * 0.6, hi + ext * 0.6, hi + ext * 0.6], "x = y = z", "rgba(244,199,79,.8)", "11px sans-serif");

    const items = [];
    if (showHelp() && !game.over) for (const c of game.candidates) items.push({ pt: c, type: "cand" });
    game.history.forEach((h, i) => items.push({ pt: h.guess, type: "guess", h, i }));
    const cur = readCurrent();
    if (!game.over && cur.every(Number.isInteger) && inRange(cur, lo, hi)) items.push({ pt: cur, type: "preview" });
    if (game.over) items.push({ pt: game.secret, type: "secret" });
    const projected = items.map((it) => ({ ...it, p: P(it.pt) })).sort((a, b) => b.p.depth - a.p.depth);
    const candAlpha = game.candidates.length > 1500 ? 0.35 : game.candidates.length > 300 ? 0.55 : 0.85;
    for (const it of projected) {
      const { p } = it;
      const fade = 0.55 + 0.45 * (1 - (p.depth + 1.8) / 3.6);
      if (it.type === "cand") {
        ctx.globalAlpha = candAlpha * fade;
        ctx.fillStyle = COLORS.cand;
        ctx.beginPath(); ctx.arc(p.x, p.y, game.candidates.length > 300 ? 1.8 : 3, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      } else if (it.type === "guess") {
        const floor = P([it.pt[0], it.pt[1], lo]);
        ctx.strokeStyle = "rgba(200,215,235,.35)"; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(floor.x, floor.y); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "rgba(200,215,235,.35)";
        ctx.beginPath(); ctx.ellipse(floor.x, floor.y, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = COLORS[kind(it.h.fb, 3)];
        ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, Math.PI * 2); ctx.fill();
        if (it.i === game.history.length - 1) {
          ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = "#14202e"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(String(it.i + 1), p.x, p.y + 0.5);
      } else if (it.type === "preview") {
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      } else {
        ctx.fillStyle = COLORS.hr; ctx.font = "bold 24px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText("★", p.x, p.y);
      }
    }
  }

  // 클릭한 곳에서 가장 가까운 후보 점(또는 부른 점)을 입력칸에 넣는다.
  function pick3d(e) {
    if (!game || game.over) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const P = projector();
    const pool = [...(showHelp() ? game.candidates : []), ...game.history.map((h) => h.guess)];
    let best = null;
    for (const pt of pool) {
      const p = P(pt);
      const d = Math.hypot(p.x - mx, p.y - my);
      if (d < 9 && (!best || d < best.d || (Math.abs(d - best.d) < 1 && p.depth < best.depth))) best = { pt, d, depth: p.depth };
    }
    if (best) setCurrent(best.pt);
  }

  function renderView() {
    if (settings.dim === 2) render2d();
    else draw3d();
  }

  function update() {
    renderStats();
    $("status").innerHTML = statusText();
    renderInput();
    renderView();
    renderHistory();
    renderFinal();
    renderSide();
  }

  // ---------- 이벤트 ----------
  ["dim", "range", "rows", "assist"].forEach((k) => $(k).addEventListener("change", updateSetup));
  $("start").addEventListener("click", () => startGame(true));
  $("form").addEventListener("submit", (e) => {
    e.preventDefault();
    submit();
  });
  $("comps").addEventListener("input", (e) => {
    const el = e.target.closest("[data-comp]");
    if (!el || !game) return;
    game.current[Number(el.dataset.comp)] = el.value;
    game.note = "";
    renderInput();
    renderView();
  });
  $("comps").addEventListener("click", (e) => {
    const b = e.target.closest("[data-step]");
    if (!b || !game || game.over) return;
    const i = Number(b.dataset.step);
    const cur = Number(game.current[i]);
    const base = Number.isInteger(cur) && game.current[i] !== "" ? cur : Number(b.dataset.delta) > 0 ? settings.lo - 1 : settings.hi + 1;
    game.current[i] = String(Math.max(settings.lo, Math.min(settings.hi, base + Number(b.dataset.delta))));
    game.note = "";
    syncInputs();
    renderInput();
    renderView();
  });
  $("view").addEventListener("click", (e) => {
    const dot = e.target.closest("[data-pt]");
    if (dot) setCurrent(dot.dataset.pt.split(",").map(Number));
  });
  $("view-tools").addEventListener("click", (e) => {
    const b = e.target.closest("[data-view]");
    if (!b) return;
    view = b.dataset.view === "front" ? { yaw: 0, pitch: 0 } : b.dataset.view === "top" ? { yaw: 0, pitch: Math.PI / 2 } : { yaw: -0.65, pitch: 0.42 };
    draw3d();
  });
  $("side").addEventListener("click", (e) => {
    const b = e.target.closest("[data-fill]");
    if (b) setCurrent(b.dataset.fill.split(",").map(Number));
  });
  $("hint").addEventListener("click", () => {
    if (!game || game.over) return;
    const pick = bestGuess(game.candidates, universe);
    if (!pick) return;
    game.hints += 1;
    game.current = pick.guess.map(String);
    syncInputs();
    update();
    $("status").innerHTML = `힌트: ${pick.isCandidate ? "남은 후보 중 하나를" : "정답 후보는 아니지만 후보를 더 잘 가르는 점을"} 넣었어요. 이 점을 부르면 어떤 판정이 나와도 후보가 최대 <b>${pick.worst}개</b>로 줄어듭니다.`;
  });
  $("giveup").addEventListener("click", () => {
    if (!game || game.over) return;
    game.note = "";
    finish(false);
    update();
  });
  $("next").addEventListener("click", () => startGame(false));
  $("restart").addEventListener("click", () => showScreen("setup"));
  root.querySelector(".game-nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-nav]");
    if (!button) return;
    if (button.dataset.nav === "setup") showScreen("setup");
    else backToCatalog?.();
  });
  const onResize = () => { if (canvas) draw3d(); };
  window.addEventListener("resize", onResize);

  updateSetup();
  showScreen("setup", false);

  return () => {
    stopClock();
    window.removeEventListener("resize", onResize);
  };
}
