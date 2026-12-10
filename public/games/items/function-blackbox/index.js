import { practice, report } from "../../runtime.js";
import {
  LEVELS, SETTER_LIMIT, X_MAX, X_MIN, constantLevel, degreeOf, differenceTable, evalPoly, factorial,
  formatPoly, formatRatio, interpolate, isIntegerPoly, longestConsecutiveRun, minus, parFor, randomPoly, samePoly, sup
} from "./engine.js";

export const meta = {
  id: "function-blackbox",
  category: "arcade",
  type: "games",
  title: "함수 블랙박스",
  summary: "숨은 다항식 f(x)에 x를 넣으면 f(x)만 나옵니다. 가장 적은 질문으로 식을 정확히 맞혀 보세요. 계차와 나머지 정리로 추리하는 수식 추론 배틀.",
  mark: "📦",
  hash: "#function-blackbox",
  stylesheet: "./games/items/function-blackbox/style.css",
  standalone: "./games/items/function-blackbox/standalone.html"
};

const QUICK_X = [-3, -2, -1, 0, 1, 2, 3];
const ORDINAL = ["", "1계차", "2계차", "3계차", "4계차", "5계차", "6계차", "7계차", "8계차", "9계차", "10계차"];

export function render() {
  return `
    <section class="function-blackbox playground-content-page is-active" aria-labelledby="blackboxTitle">
      <header class="bb-header">
        <div><p class="eyebrow">Function Inference</p><strong class="bb-brand">MATHVERSE <span>MATH PLAY</span></strong></div>
        <div class="bb-header-actions"><nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">매스버스 놀이터</button><button class="secondary small-button" data-nav="home" type="button">홈</button></nav><span class="bb-badge" data-bb="badge">혼자 도전</span></div>
      </header>

      <div data-screen="setup">
        <section class="bb-intro">
          <p class="eyebrow">수식 추론 배틀</p>
          <h1 id="blackboxTitle">함수 <span>블랙박스</span></h1>
          <p>상자 안에 다항식 <b>f(x)</b>가 숨어 있습니다. 상자에 정수 <b>x</b>를 넣으면 <b>f(x)</b> 값 하나만 알려 줍니다. 어떤 x를 넣어야 가장 빨리 식을 알아낼 수 있을까요? 질문 횟수와 틀린 추측 횟수를 더한 <b>비용</b>이 작을수록 잘한 것입니다.</p>
        </section>

        <section class="bb-panel bb-setup">
          <h2>게임 준비</h2>
          <div class="bb-fields">
            <label>방식<select data-bb="mode"><option value="solo" selected>혼자 도전 · 컴퓨터가 출제</option><option value="duel">둘이 대결 · 번갈아 맞히기</option></select></label>
            <label>숨은 함수<select data-bb="level">${Object.entries(LEVELS).map(([id, info]) => `<option value="${id}" ${id === "2" ? "selected" : ""}>${info.label}${info.exact ? "" : " · 차수 4 이하, 차수 비공개"}</option>`).join("")}</select></label>
            <label>계수 범위<select data-bb="range"><option value="5" selected>−5 ~ 5 정수</option><option value="9">−9 ~ 9 정수</option></select></label>
          </div>
          <div class="bb-fields" data-bb="duel-fields" hidden>
            <label>1번 플레이어<input data-bb="name0" maxlength="12" value="플레이어 1" /></label>
            <label>2번 플레이어<input data-bb="name1" maxlength="12" value="플레이어 2" /></label>
            <label>출제<select data-bb="setter"><option value="random" selected>컴퓨터가 무작위로</option><option value="player">상대가 직접 숨기기</option></select></label>
          </div>
          <p class="bb-muted" data-bb="setup-note"></p>
          <button class="primary" data-bb="start" type="button">게임 시작 →</button>
        </section>
      </div>

      <section data-screen="setter" hidden>
        <section class="bb-panel bb-handoff">
          <p class="eyebrow">몰래 출제하기</p>
          <h2 data-bb="setter-title"></h2>
          <p class="bb-muted" data-bb="setter-note"></p>
          <div class="bb-coefs" data-bb="setter-coefs"></div>
          <p class="bb-preview">f(x) = <b data-bb="setter-preview">0</b></p>
          <p class="bb-warn" data-bb="setter-warn" role="alert"></p>
          <div class="bb-actions">
            <button class="secondary" data-bb="setter-random" type="button">무작위로 채우기</button>
            <button class="primary" data-bb="setter-done" type="button">숨기고 넘기기 →</button>
          </div>
        </section>
      </section>

      <section data-screen="handoff" hidden>
        <section class="bb-panel bb-handoff">
          <p class="eyebrow">차례 넘기기</p>
          <h2 data-bb="handoff-title"></h2>
          <p class="bb-muted" data-bb="handoff-note"></p>
          <button class="primary" data-bb="handoff-go" type="button">상자 열기 →</button>
        </section>
      </section>

      <section data-screen="play" hidden>
        <div class="bb-stats" data-bb="stats"></div>
        <div class="bb-layout">
          <div>
            <section class="bb-panel">
              <div class="bb-machine" data-bb="machine">
                <div class="bb-machine-in"><span>입력 x</span><strong data-bb="last-x">?</strong></div>
                <div class="bb-box" aria-hidden="true"><span>f</span></div>
                <div class="bb-machine-out"><span>출력 f(x)</span><strong data-bb="last-y">?</strong></div>
              </div>
              <p class="bb-status" data-bb="status" role="status" aria-live="polite"></p>
              <form class="bb-query" data-bb="query-form">
                <label>x =<input data-bb="x" type="number" inputmode="numeric" min="${X_MIN}" max="${X_MAX}" step="1" placeholder="${X_MIN}~${X_MAX}" /></label>
                <button class="primary" type="submit" data-bb="ask">상자에 넣기</button>
              </form>
              <div class="bb-quick" data-bb="quick">${QUICK_X.map((x) => `<button class="secondary" type="button" data-x="${x}">${minus(x)}</button>`).join("")}</div>
            </section>

            <section class="bb-panel">
              <h2>관찰 기록</h2>
              <div class="bb-table-wrap"><table class="bb-table">
                <thead><tr><th>x</th><th>f(x)</th><th>내 식 g(x)</th><th>나머지 정리로 읽기</th></tr></thead>
                <tbody data-bb="rows"></tbody>
              </table></div>
            </section>

            <section class="bb-panel">
              <h2>계차표</h2>
              <div data-bb="diff"></div>
            </section>
          </div>

          <aside>
            <section class="bb-panel bb-guess">
              <p class="eyebrow">추측 제출</p>
              <h2 data-bb="guess-title">f(x)는 무엇일까?</h2>
              <div class="bb-coefs" data-bb="guess-coefs"></div>
              <p class="bb-preview">g(x) = <b data-bb="guess-preview">0</b></p>
              <p class="bb-check" data-bb="guess-check"></p>
              <div class="bb-actions">
                <button class="primary" data-bb="submit" type="button">이 식이 정답!</button>
                <button class="secondary" data-bb="giveup" type="button">포기하고 정답 보기</button>
              </div>
              <div class="bb-result" data-bb="final" hidden>
                <h3 data-bb="final-title"></h3>
                <p data-bb="final-text"></p>
                <p class="bb-muted" data-bb="final-note"></p>
                <button class="primary" data-bb="next" type="button">다음 →</button>
              </div>
            </section>

            <section class="bb-panel">
              <p class="eyebrow">단서 카드</p>
              <h2>지금까지 알아낸 것</h2>
              <ul class="bb-clues" data-bb="clues"></ul>
            </section>
          </aside>
        </div>
      </section>

      <section data-screen="summary" hidden>
        <section class="bb-panel bb-summary">
          <p class="eyebrow">대결 결과</p>
          <h2 data-bb="summary-title"></h2>
          <div class="bb-summary-grid" data-bb="summary-grid"></div>
          <div class="bb-actions">
            <button class="primary" data-bb="rematch" type="button">한 판 더</button>
            <button class="secondary" data-bb="to-setup" type="button">설정 바꾸기</button>
          </div>
        </section>
      </section>

      <details class="bb-rules">
        <summary>게임 규칙과 수학 이야기</summary>
        <ul>
          <li><b>규칙</b> ${minus(X_MIN)} 이상 ${X_MAX} 이하의 정수 x를 상자에 넣으면 f(x)가 나옵니다. 같은 x를 다시 넣어도 새로운 정보가 없으니 질문으로 세지 않습니다. 식을 알아냈다면 계수를 입력해 제출하세요. 틀린 추측은 질문 1번과 같은 비용입니다.</li>
          <li><b>점 n+1개면 n차 이하 다항식이 하나로 정해진다</b> 일차함수는 점 2개, 이차함수는 점 3개면 충분합니다. 서로 다른 두 n차 이하 다항식이 n+1개 점에서 같다면, 차를 구한 다항식이 근을 n+1개 가지게 되어 모순이기 때문입니다.</li>
          <li><b>x = 0, 1, −1</b> f(0)은 상수항, f(1)은 모든 계수의 합, f(−1)은 (짝수차 계수의 합) − (홀수차 계수의 합)입니다. 그래서 {f(1)+f(−1)}/2는 짝수차 계수의 합, {f(1)−f(−1)}/2는 홀수차 계수의 합이 됩니다.</li>
          <li><b>나머지 정리</b> f(a)는 f(x)를 x − a로 나눈 나머지입니다. f(a) = 0이면 x − a는 f(x)의 인수(인수정리)이므로 식을 (x − a)·Q(x)로 놓고 남은 몫만 찾으면 됩니다.</li>
          <li><b>계차로 차수 판별</b> 연속한 정수 x에서 얻은 값의 계차를 반복해서 구하면, n차 다항식은 <b>n계차가 일정</b>해집니다. 그 일정한 값을 n!로 나누면 최고차항의 계수입니다. 차수가 비공개인 단계에서는 계차가 일정해지는 것을 한 번 더 확인하는 것이 안전합니다.</li>
          <li><b>기준 질문 수</b> 차수가 공개된 단계는 (차수 + 1)번, 비공개 단계는 (실제 차수 + 2)번(최대 5번)이 기준입니다. 비용이 기준 이하이면 별 세 개!</li>
        </ul>
      </details>
    </section>
  `;
}

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const subscript = (k) => String(k).split("").map((d) => "₀₁₂₃₄₅₆₇₈₉"[Number(d)]).join("");

function coefInputsHtml(prefix, degree, values = []) {
  const fields = [];
  for (let i = degree; i >= 0; i -= 1) {
    const term = i === 0 ? "상수항" : `x${i > 1 ? sup(i) : ""}`;
    fields.push(`<label><span>a${subscript(i)} <small>${term}</small></span><input type="number" inputmode="numeric" step="1" data-${prefix}="${i}" value="${values[i] ?? 0}" /></label>`);
  }
  return fields.join("");
}

function readCoefs(container, prefix, degree) {
  const coeffs = [];
  let valid = true;
  for (let i = 0; i <= degree; i += 1) {
    const raw = container.querySelector(`[data-${prefix}="${i}"]`).value.trim();
    const v = raw === "" ? 0 : Number(raw);
    if (!Number.isInteger(v)) valid = false;
    coeffs.push(Number.isInteger(v) ? v : 0);
  }
  return { coeffs, valid };
}

export function mount(root, { backToCatalog, goHome } = {}) {
  const $ = (name) => root.querySelector(`[data-bb="${name}"]`);
  let settings = { mode: "solo", level: "2", range: 5, setter: "random", names: ["플레이어 1", "플레이어 2"] };
  let turn = 0;          // 대결: 지금 맞히는 사람
  let results = [];      // 대결: [{ cost, solved, coeffs, asked }]
  let pendingSecret = null;
  let game = null;       // { secret, points, wrong, over, solved, lastX }

  const info = () => LEVELS[settings.level];
  const isDuel = () => settings.mode === "duel";
  const cost = () => game.points.length + game.wrong;

  function showScreen(screen, scroll = true) {
    root.querySelectorAll("[data-screen]").forEach((el) => { el.hidden = el.dataset.screen !== screen; });
    root.querySelector('[data-nav="setup"]').hidden = screen === "setup";
    if (scroll) root.scrollIntoView({ block: "start" });
  }

  function renderSetupNote() {
    const duel = $("mode").value === "duel";
    $("duel-fields").hidden = !duel;
    const lv = LEVELS[$("level").value];
    const pts = lv.exact ? `${lv.degree + 1}개` : "몇 개";
    $("setup-note").innerHTML = duel
      ? `두 사람이 한 번씩 맞히는 사람이 됩니다. 비용(질문 + 틀린 추측)이 더 적은 사람이 승리! ${$("setter").value === "player" ? "출제자는 상대가 보지 않을 때 몰래 식을 입력하세요." : ""}`
      : `${lv.label}${lv.exact ? "" : "(차수는 비밀)"}를 맞혀 보세요. 서로 다른 점 ${pts}이면 식이 하나로 정해질까요?`;
  }

  // ---------- 출제 / 차례 ----------
  function startMatch() {
    settings = {
      mode: $("mode").value,
      level: $("level").value,
      range: Number($("range").value),
      setter: $("setter").value,
      names: [$("name0").value.trim() || "플레이어 1", $("name1").value.trim() || "플레이어 2"]
    };
    turn = 0;
    results = [];
    prepareTurn();
  }

  function prepareTurn() {
    if (!isDuel()) {
      beginGame(randomPoly(settings.level, settings.range));
      return;
    }
    const guesser = settings.names[turn];
    const setter = settings.names[1 - turn];
    $("badge").textContent = `둘이 대결 · ${info().short} · ${turn + 1}/2 라운드`;
    if (settings.setter === "player") {
      $("setter-title").textContent = `${setter} 님, ${guesser} 님이 맞힐 함수를 숨기세요`;
      $("setter-note").innerHTML = `${guesser} 님은 화면을 보지 마세요! 계수는 −${SETTER_LIMIT} ~ ${SETTER_LIMIT} 정수${info().exact ? `, 최고차항(a${subscript(info().degree)})은 0이 아니어야 합니다` : ", 차수는 4 이하에서 자유롭게"}.`;
      $("setter-coefs").innerHTML = coefInputsHtml("sc", info().degree);
      $("setter-warn").textContent = "";
      updateSetterPreview();
      showScreen("setter");
    } else {
      pendingSecret = randomPoly(settings.level, settings.range);
      showHandoff();
    }
  }

  function updateSetterPreview() {
    const { coeffs } = readCoefs($("setter-coefs"), "sc", info().degree);
    $("setter-preview").textContent = formatPoly(coeffs);
  }

  function setterError(coeffs, valid) {
    if (!valid) return "계수는 정수로 입력하세요.";
    if (coeffs.some((c) => Math.abs(c) > SETTER_LIMIT)) return `계수는 −${SETTER_LIMIT} ~ ${SETTER_LIMIT} 사이로 입력하세요.`;
    if (info().exact && coeffs[info().degree] === 0) return `${info().label}이므로 최고차항 계수 a${subscript(info().degree)}는 0이 아니어야 합니다.`;
    return "";
  }

  function showHandoff() {
    const guesser = settings.names[turn];
    $("handoff-title").textContent = `${guesser} 님 차례입니다`;
    $("handoff-note").textContent = settings.setter === "player"
      ? `${settings.names[1 - turn]} 님이 숨긴 ${info().label}를 맞혀 보세요.`
      : `컴퓨터가 숨긴 ${info().label}를 맞혀 보세요.${turn === 1 ? ` 상대의 비용은 ${results[0].solved ? results[0].cost : "실패"}입니다.` : ""}`;
    showScreen("handoff");
  }

  // ---------- 게임 ----------
  function beginGame(secret) {
    game = { secret, points: [], wrong: 0, over: false, solved: false, lastX: null, message: "" };
    if (!isDuel()) $("badge").textContent = `혼자 도전 · ${info().short} · 계수 ±${settings.range}`;
    $("guess-coefs").innerHTML = coefInputsHtml("gc", info().degree);
    $("guess-title").textContent = isDuel() ? `${settings.names[turn]} 님의 추측` : "f(x)는 무엇일까?";
    $("x").value = "";
    showScreen("play");
    update();
  }

  function guessCoefs() {
    return readCoefs($("guess-coefs"), "gc", info().degree);
  }

  function ask(x) {
    if (game.over) return;
    if (!Number.isInteger(x) || x < X_MIN || x > X_MAX) {
      game.message = `x는 ${minus(X_MIN)} 이상 ${X_MAX} 이하의 <b>정수</b>로 넣어 주세요.`;
      update();
      return;
    }
    const found = game.points.find((p) => p.x === x);
    game.lastX = x;
    if (found) {
      game.message = `x = ${minus(x)}은(는) 이미 넣어 봤어요. f(${minus(x)}) = ${minus(found.y)} (질문으로 세지 않음)`;
    } else {
      const y = evalPoly(game.secret, x);
      game.points.push({ x, y, order: game.points.length + 1 });
      game.message = `f(${minus(x)}) = <b>${minus(y)}</b>`;
    }
    const machine = $("machine");
    machine.classList.remove("is-working");
    void machine.offsetWidth;
    machine.classList.add("is-working");
    update();
  }

  function submitGuess() {
    if (game.over) return;
    const { coeffs, valid } = guessCoefs();
    if (!valid) {
      game.message = "계수는 정수로 입력하세요.";
      update();
      return;
    }
    if (samePoly(coeffs, game.secret)) {
      game.solved = true;
      finish();
      return;
    }
    game.wrong += 1;
    const mismatch = game.points.filter((p) => evalPoly(coeffs, p.x) !== p.y);
    game.message = mismatch.length
      ? `틀렸어요! (비용 +1) 내 식은 관찰한 점 중 <b>${mismatch.length}개</b>와 맞지 않습니다: ${mismatch.slice(0, 3).map((p) => `x = ${minus(p.x)}`).join(", ")}`
      : `틀렸어요! (비용 +1) 지금까지의 점과는 모두 맞지만 숨은 함수와 다릅니다. <b>점이 더 필요해요.</b>`;
    update();
  }

  function finish() {
    game.over = true;
    if (isDuel()) results[turn] = { cost: cost(), solved: game.solved, coeffs: game.secret, asked: game.points.length, wrong: game.wrong };
    update();
  }

  function stars(par) {
    const c = cost();
    if (c <= par) return 3;
    if (c <= par + 2) return 2;
    return 1;
  }

  // ---------- 그리기 ----------
  function renderStats() {
    const par = parFor(settings.level, game.secret);
    const items = [
      ["질문", `${game.points.length}`],
      ["틀린 추측", `${game.wrong}`],
      ["비용", `${cost()}`],
      ["기준", info().exact || game.over ? `${par}` : "?"],
      ["숨은 함수", info().exact ? `${info().degree}차` : "차수 ≤ 4"]
    ];
    $("stats").innerHTML = items.map(([label, value]) => `<div class="bb-stat"><span>${label}</span><strong>${value}</strong></div>`).join("");
  }

  function remainderNote(p) {
    const a = p.x;
    const divisor = a === 0 ? "x" : `x ${a > 0 ? "−" : "+"} ${Math.abs(a)}`;
    if (p.y === 0) return `<b class="bb-root">f(${minus(a)}) = 0 → (${divisor})은 인수!</b>`;
    return `${divisor}로 나눈 나머지 ${minus(p.y)}`;
  }

  function renderRows() {
    const { coeffs } = guessCoefs();
    const sorted = game.points.slice().sort((a, b) => a.x - b.x);
    $("rows").innerHTML = sorted.length
      ? sorted.map((p) => {
        const g = evalPoly(coeffs, p.x);
        const ok = g === p.y;
        return `<tr class="${p.x === game.lastX ? "is-last" : ""}"><td>${minus(p.x)}</td><td><b>${minus(p.y)}</b></td>${practice(root) ? `<td class="${ok ? "is-ok" : "is-bad"}">${minus(g)} ${ok ? "✓" : "✗"}</td><td>${remainderNote(p)}</td>` : ''}</tr>`;
      }).join("")
      : `<tr><td colspan="4" class="bb-empty">아직 넣어 본 x가 없습니다. 어떤 x부터 넣을지 작전을 세워 보세요.</td></tr>`;
  }

  function renderDiff() {
    const run = longestConsecutiveRun(game.points);
    if (run.length < 2) {
      $("diff").innerHTML = `<p class="bb-muted">x를 <b>연속한 정수</b>(예: 0, 1, 2, 3)로 넣으면 계차표가 만들어집니다. n차 다항식은 n계차가 일정해집니다.</p>`;
      return;
    }
    const table = differenceTable(run.map((p) => p.y));
    const constant = constantLevel(table);
    const cols = run.length * 2 - 1;
    const rowHtml = (label, values, offset, highlight) => {
      const cells = Array(cols).fill("<td></td>");
      values.forEach((v, i) => { cells[offset + i * 2] = `<td class="bb-diff-v ${highlight ? "is-const" : ""}">${minus(v)}</td>`; });
      return `<tr><th>${label}</th>${cells.join("")}</tr>`;
    };
    const header = `<tr><th>x</th>${run.map((p, i) => `<td class="bb-diff-x">${minus(p.x)}</td>${i < run.length - 1 ? "<td></td>" : ""}`).join("")}</tr>`;
    const body = table.map((values, k) => rowHtml(k === 0 ? "f(x)" : ORDINAL[k] ?? `${k}계차`, values, k, constant && constant.k === k)).join("");
    let note;
    if (!constant) {
      note = `아직 일정해진 계차가 없습니다. 연속한 x를 하나 더 넣어 계차를 한 단계 더 내려가 보세요.`;
    } else if (constant.k === 0) {
      note = `f(x) 값이 모두 ${minus(constant.value)}로 같습니다. 상수함수일까요?`;
    } else {
      const lead = formatRatio(constant.value, factorial(constant.k));
      const confirm = constant.count >= 3 ? "" : " (값이 2개뿐이라 아직 확신은 이릅니다)";
      note = `<b>${constant.k}계차</b>가 ${minus(constant.value)}로 일정 → ${constant.k}차 다항식일 가능성!${confirm} 최고차항 계수 = ${minus(constant.value)} ÷ ${constant.k}! = <b>${lead}</b>`;
    }
    $("diff").innerHTML = `<p class="bb-muted">x = ${minus(run[0].x)} ~ ${minus(run.at(-1).x)}의 연속 구간</p><div class="bb-table-wrap"><table class="bb-diff">${header}${body}</table></div><p class="bb-diff-note">${note}</p>`;
  }

  function clues() {
    const at = (x) => game.points.find((p) => p.x === x);
    const list = [];
    const f0 = at(0);
    const f1 = at(1);
    const fm1 = at(-1);
    if (f0) list.push(`f(0) = ${minus(f0.y)} → <b>상수항 a₀ = ${minus(f0.y)}</b>`);
    if (f1) list.push(`f(1) = ${minus(f1.y)} → <b>계수의 합</b>이 ${minus(f1.y)}`);
    if (fm1) list.push(`f(−1) = ${minus(fm1.y)} → (짝수차 계수 합) − (홀수차 계수 합) = ${minus(fm1.y)}`);
    if (f1 && fm1) {
      list.push(`짝수차 계수 합 = {f(1)+f(−1)}/2 = <b>${formatRatio(f1.y + fm1.y, 2)}</b>, 홀수차 계수 합 = {f(1)−f(−1)}/2 = <b>${formatRatio(f1.y - fm1.y, 2)}</b>`);
    }
    const roots = game.points.filter((p) => p.y === 0);
    if (roots.length) {
      const factors = roots.map((p) => (p.x === 0 ? "x" : `(x ${p.x > 0 ? "−" : "+"} ${Math.abs(p.x)})`)).join("");
      list.push(`인수정리: f(x) = ${factors} · Q(x) 꼴입니다.`);
    }
    const n = game.points.length;
    const d = info().degree;
    if (info().exact) {
      list.push(n >= d + 1
        ? `점 ${n}개 ≥ ${d + 1}개: ${d}차 이하 다항식은 <b>하나로 결정</b>됩니다. 이제 연립방정식이나 계차로 계수를 구해 보세요.`
        : `${d}차함수의 계수는 ${d + 1}개 → 서로 다른 점이 <b>${d + 1 - n}개 더</b> 있으면 식이 하나로 정해집니다.`);
    } else {
      list.push(n >= d + 1
        ? `점 ${n}개 ≥ 5개: 4차 이하 다항식은 <b>하나로 결정</b>됩니다.`
        : `차수가 4 이하이므로 점 5개면 확실히 결정됩니다. 계차가 일찍 일정해지면 더 빨리 맞힐 수도 있어요.`);
    }
    if (!n) list.unshift("x = 0, 1, −1을 넣으면 계수에 대한 정보를 바로 읽을 수 있어요.");
    return list;
  }

  function renderGuess() {
    const { coeffs, valid } = guessCoefs();
    $("guess-preview").textContent = valid ? formatPoly(coeffs) : "정수만 입력";
    const n = game.points.length;
    const match = game.points.filter((p) => evalPoly(coeffs, p.x) === p.y).length;
    $("guess-check").innerHTML = n ? `관찰한 점 ${n}개 중 <b>${match}개</b>와 일치${match === n ? " ✓" : ""}` : "점을 모은 뒤 계수를 입력하면 일치 여부를 바로 확인할 수 있습니다.";
    $("guess-check").classList.toggle("is-ok", n > 0 && match === n);
  }

  function renderFinal() {
    if (game.over && !isDuel()) report(root, game.solved ? 'win' : 'loss', cost());
    $("final").hidden = !game.over;
    root.querySelectorAll('[data-bb="guess-coefs"] input').forEach((input) => { input.disabled = game.over; });
    $("submit").disabled = game.over;
    $("giveup").disabled = game.over;
    $("x").disabled = game.over;
    $("ask").disabled = game.over;
    root.querySelectorAll('[data-bb="quick"] button').forEach((b) => {
      b.disabled = game.over;
      b.classList.toggle("is-asked", game.points.some((p) => p.x === Number(b.dataset.x)));
    });
    if (!game.over) return;
    const par = parFor(settings.level, game.secret);
    const answer = formatPoly(game.secret);
    if (game.solved) {
      const k = stars(par);
      $("final-title").innerHTML = isDuel()
        ? `🎉 ${esc(settings.names[turn])} 님 정답!`
        : `<span class="bb-stars" aria-label="별 ${k}개">${"★".repeat(k)}${"☆".repeat(3 - k)}</span> 정답!`;
      $("final-text").innerHTML = `f(x) = <b>${answer}</b><br>질문 ${game.points.length}번 + 틀린 추측 ${game.wrong}번 = 비용 <b>${cost()}</b> (기준 ${par})`;
    } else {
      $("final-title").textContent = "정답 공개";
      $("final-text").innerHTML = `숨은 함수는 f(x) = <b>${answer}</b>였습니다.`;
    }
    const pts = game.points.slice(0, 6);
    if (pts.length >= 1) {
      const interp = interpolate(pts);
      const deg = degreeOf(game.secret);
      const same = isIntegerPoly(interp) && samePoly(interp.map((r) => Number(r.n)), game.secret);
      $("final-note").innerHTML = pts.length <= deg
        ? `관찰한 점 ${pts.length}개로는 ${deg}차 다항식을 결정할 수 없습니다. 점 ${deg + 1}개가 필요해요.`
        : `처음 넣은 점 ${pts.length}개를 지나는 ${pts.length - 1}차 이하 다항식은 ${formatPoly(interp)} 하나뿐입니다.${same ? " 숨은 함수와 같지요!" : ""}`;
    } else {
      $("final-note").textContent = "";
    }
    $("next").textContent = isDuel() ? (turn === 0 ? `${settings.names[1]} 님 차례 →` : "결과 보기 →") : "새 문제 →";
  }

  function statusText() {
    if (game.over) return game.solved ? "정답입니다! 아래에서 결과를 확인하세요." : "정답을 공개했습니다.";
    if (game.message) return game.message;
    return "x를 상자에 넣어 보세요. 빠른 버튼이나 입력 칸을 사용할 수 있습니다.";
  }

  function update() {
    renderStats();
    const last = game.points.find((p) => p.x === game.lastX);
    $("last-x").textContent = game.lastX === null ? "?" : minus(game.lastX);
    $("last-y").textContent = last ? minus(last.y) : "?";
    $("status").innerHTML = statusText();
    renderRows();
    renderDiff();
    $("clues").innerHTML = clues().map((c) => `<li>${c}</li>`).join("");
    renderGuess();
    renderFinal();
  }

  function renderSummary() {
    const [a, b] = results;
    const va = a.solved ? a.cost : Infinity, vb = b.solved ? b.cost : Infinity;
    report(root, va === vb ? 'draw' : va < vb ? 'win' : 'loss', a.solved ? a.cost : 0);
    const score = (r) => (r.solved ? r.cost : Infinity);
    let title;
    if (score(a) === score(b)) title = score(a) === Infinity ? "둘 다 실패! 무승부" : "비용이 같아 무승부!";
    else title = `🏆 ${esc(settings.names[score(a) < score(b) ? 0 : 1])} 님 승리!`;
    $("summary-title").innerHTML = title;
    $("summary-grid").innerHTML = results.map((r, i) => `
      <div class="bb-summary-card ${score(r) < score(results[1 - i]) ? "is-win" : ""}">
        <h3>${esc(settings.names[i])}</h3>
        <p>맞힌 함수 f(x) = <b>${formatPoly(r.coeffs)}</b></p>
        <p>${r.solved ? `질문 ${r.asked}번 + 틀린 추측 ${r.wrong}번` : "포기"}</p>
        <strong>${r.solved ? `비용 ${r.cost}` : "실패"}</strong>
      </div>`).join("");
    showScreen("summary");
  }

  // ---------- 이벤트 ----------
  ["mode", "level", "setter"].forEach((name) => $(name).addEventListener("change", renderSetupNote));
  $("start").addEventListener("click", startMatch);

  $("setter-coefs").addEventListener("input", updateSetterPreview);
  $("setter-random").addEventListener("click", () => {
    const coeffs = randomPoly(settings.level, settings.range);
    $("setter-coefs").innerHTML = coefInputsHtml("sc", info().degree, coeffs);
    updateSetterPreview();
  });
  $("setter-done").addEventListener("click", () => {
    const { coeffs, valid } = readCoefs($("setter-coefs"), "sc", info().degree);
    const error = setterError(coeffs, valid);
    $("setter-warn").textContent = error;
    if (error) return;
    pendingSecret = coeffs;
    $("setter-coefs").innerHTML = "";
    showHandoff();
  });
  $("handoff-go").addEventListener("click", () => beginGame(pendingSecret));

  $("query-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const raw = $("x").value.trim();
    ask(raw === "" ? NaN : Number(raw));
    $("x").select();
  });
  $("quick").addEventListener("click", (event) => {
    const button = event.target.closest("[data-x]");
    if (button) ask(Number(button.dataset.x));
  });
  $("guess-coefs").addEventListener("input", () => {
    renderGuess();
    renderRows();
  });
  $("submit").addEventListener("click", submitGuess);
  $("giveup").addEventListener("click", () => {
    if (!game.over) finish();
  });
  $("next").addEventListener("click", () => {
    if (!isDuel()) {
      beginGame(randomPoly(settings.level, settings.range));
    } else if (turn === 0) {
      turn = 1;
      prepareTurn();
    } else {
      renderSummary();
    }
  });
  $("rematch").addEventListener("click", () => {
    settings.names.reverse();
    turn = 0;
    results = [];
    prepareTurn();
  });
  $("to-setup").addEventListener("click", () => showScreen("setup"));

  root.querySelector(".game-nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-nav]");
    if (!button) return;
    if (button.dataset.nav === "setup") showScreen("setup");
    else if (button.dataset.nav === "playground") backToCatalog?.();
    else goHome?.();
  });

  renderSetupNote();
  showScreen("setup", false);
  return () => {};
}
