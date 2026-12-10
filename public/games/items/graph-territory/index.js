import { practice, report } from "../../runtime.js";
import { BONUS_CAP, FAMILIES, OBSTACLE_R, SAMPLES, UNITS, createGame, currentRound, evaluateMove, formatMove, isComputer, makeFn, parseRational, playMove, ratInput, remainingTargets, validateMove, winners } from "./engine.js";
import { chooseMove } from "./ai.js";

export const meta = {
  id: "graph-territory",
  category: "arcade",
  type: "games",
  title: "함수 그래프 땅따먹기",
  summary: "좌표평면 위 목표 점을 지나도록 계수와 상수를 정해 그래프를 그리는 땅따먹기 게임. 장애물은 피하고, 상대 그래프와 만나면 보너스! 일차·이차·지수·로그·삼각함수 단원을 고를 수 있습니다.",
  mark: "ƒ",
  hash: "#graph-territory",
  stylesheet: "./games/items/graph-territory/style.css",
  standalone: "./games/items/graph-territory/standalone.html"
};

const AI_THINK_MS = 650;
const DRAW_MS = 750;
const COLORS = ["a", "b", "c", "d"];
const HEX = ["#2364aa", "#c4492f", "#1b8a5a", "#8a5cc2"];
const DEFAULT_NAMES = ["나", "컴퓨터", "컴퓨터 2", "컴퓨터 3"];
const TYPE_LABEL = { human: "사람", easy: "컴퓨터 · 쉬움", normal: "컴퓨터 · 보통", hard: "컴퓨터 · 어려움" };

export function render() {
  const slot = (i) => `
    <div class="gt-slot is-${COLORS[i]}" data-gt-slot="${i}">
      <span class="gt-slot-mark"></span>
      <input data-gt="name${i}" maxlength="10" value="${DEFAULT_NAMES[i]}" aria-label="${i + 1}번 플레이어 이름">
      <select data-gt="type${i}" aria-label="${i + 1}번 플레이어 종류">
        <option value="human" ${i === 0 ? "selected" : ""}>사람</option>
        <option value="easy">컴퓨터 · 쉬움</option>
        <option value="normal" ${i > 0 ? "selected" : ""}>컴퓨터 · 보통</option>
        <option value="hard">컴퓨터 · 어려움</option>
      </select>
    </div>`;
  const unitOptions = Object.values(UNITS).map((u) => `<option value="${u.id}">${u.label} · ${u.families.map((f) => FAMILIES[f].shape).join(", ")}</option>`).join("");
  return `
    <section class="graph-territory playground-content-page is-active" aria-labelledby="graphTerritoryTitle">
      <header class="gt-header">
        <div><p class="eyebrow">Graph Territory</p><strong class="gt-brand">MATHVERSE <span>MATH PLAY</span></strong></div>
        <div class="gt-header-actions"><nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">매스버스 놀이터</button><button class="secondary small-button" data-nav="home" type="button">홈</button></nav><span class="gt-badge" data-gt="badge">일차함수</span></div>
      </header>

      <div data-screen="setup">
        <section class="gt-intro">
          <p class="eyebrow">계수를 바꾸면 그래프가 움직인다</p>
          <h1 id="graphTerritoryTitle">함수 그래프 <span>땅따먹기</span></h1>
          <p>좌표평면 곳곳에 목표 점과 장애물이 흩어져 있습니다. 차례마다 함수식의 계수와 상수를 정해 그래프를 그리세요. 그래프가 지나간 목표 점은 내 땅이 되고, 장애물에 닿으면 그 차례는 0점! 상대의 그래프와 만나면 교점 보너스도 받습니다.</p>
        </section>

        <section class="gt-panel gt-setup">
          <h2>새 게임 준비</h2>
          <div class="gt-fields">
            <label class="gt-wide">단원(그릴 수 있는 함수)<select data-gt="unit">${unitOptions}</select></label>
            <label>라운드<select data-gt="rounds"><option value="3">3라운드</option><option value="5" selected>5라운드</option><option value="8">8라운드</option></select></label>
            <label>장애물<select data-gt="obstacles"><option value="4">적게 (4개)</option><option value="8" selected>보통 (8개)</option><option value="12">많이 (12개)</option></select></label>
            <label>인원<select data-gt="count"><option value="1">1명 (혼자 연습)</option><option value="2" selected>2명</option><option value="3">3명</option><option value="4">4명</option></select></label>
            <label>순서<select data-gt="first"><option value="0">1번부터</option><option value="random">무작위</option></select></label>
          </div>
          <div class="gt-checks">
            <label class="gt-check"><input type="checkbox" data-gt="bonus" checked> 교점 보너스 (상대 그래프와 만나는 점 1개당 +1, 최대 ${BONUS_CAP})</label>
            <label class="gt-check"><input type="checkbox" data-gt="preview"> 그래프 미리보기 (연습용: 입력하는 동안 그래프가 보입니다)</label>
          </div>
          <div class="gt-slots">${[0, 1, 2, 3].map(slot).join("")}</div>
          <p class="gt-muted">각 자리를 사람 또는 컴퓨터로 정할 수 있습니다. 사람끼리 한 기기에서 번갈아 해도 됩니다.</p>
          <button class="primary" data-gt="start" type="button">게임 시작 →</button>
        </section>
      </div>

      <section data-screen="play" hidden>
        <div class="gt-score" data-gt="score"></div>
        <div class="gt-layout">
          <section class="gt-panel gt-board-panel">
            <p class="gt-status" data-gt="status" role="status" aria-live="polite"></p>
            <div class="gt-canvas-wrap" data-gt="wrap">
              <canvas data-gt="canvas" aria-label="좌표평면 게임판"></canvas>
              <span class="gt-coord" data-gt="coord" hidden></span>
            </div>
            <div class="gt-legend">
              <span><i class="gt-lg-target"></i> 목표 점 1점</span>
              <span><i class="gt-lg-gold"></i> 황금 점 2점</span>
              <span><i class="gt-lg-block"></i> 장애물</span>
              <span><small>격자점에 마우스를 올리면 좌표가 보입니다.</small></span>
            </div>
          </section>
          <aside class="gt-side">
            <section class="gt-panel gt-input-panel">
              <div class="gt-tabs" data-gt="tabs" role="tablist" aria-label="함수 꼴"></div>
              <p class="gt-shape" data-gt="shape"></p>
              <div class="gt-params" data-gt="params"></div>
              <p class="gt-formula" data-gt="formula" aria-live="polite"></p>
              <p class="gt-error" data-gt="error" role="alert"></p>
              <button class="primary" data-gt="draw" type="button">그래프 그리기 ✎</button>
              <div class="gt-last" data-gt="last" hidden></div>
              <div class="gt-result" data-gt="final" hidden>
                <h3 data-gt="final-title"></h3>
                <p data-gt="final-text"></p>
                <button class="primary" data-gt="again" type="button">같은 설정으로 새 판</button>
                <button class="secondary" data-gt="restart" type="button">새 게임 준비</button>
              </div>
            </section>
            <section class="gt-panel">
              <p class="eyebrow">그래프 기록</p>
              <ol class="gt-log" data-gt="log"></ol>
            </section>
          </aside>
        </div>
      </section>

      <details class="gt-rules">
        <summary>게임 규칙과 수학 이야기</summary>
        <ul>
          <li>자기 차례에 단원에 맞는 함수 꼴을 고르고 계수와 상수를 넣어 그래프를 그립니다. 수는 정수, 분수(예: <b>1/2</b>, <b>-3/4</b>), 소수(예: <b>0.5</b>)로 넣을 수 있습니다.</li>
          <li>그래프가 <b>아직 아무도 차지하지 않은 목표 점</b>을 지나면 그 점을 차지합니다. 보통 점은 1점, 황금 점(★)은 2점입니다.</li>
          <li>그래프가 <b>장애물</b>(검은 칸)에 닿으면 그 차례는 실패! 점수를 얻지 못하고 그래프도 남지 않습니다.</li>
          <li><b>교점 보너스</b>를 켜면, 이미 그려진 <b>다른 사람의 그래프</b>와 판 안에서 만나는 교점 1개당 1점(한 번에 최대 ${BONUS_CAP}점)을 더 받습니다. 두 그래프가 완전히 겹치면 교점으로 치지 않습니다.</li>
          <li>정한 라운드가 끝나거나 목표 점이 모두 차지되면 게임이 끝나고, 점수가 가장 높은 사람이 이깁니다.</li>
          <li><b>삼각함수</b> 판은 x축 한 칸이 π/4입니다. c에는 π를 뺀 수를 넣습니다(예: c = 1/2이면 x − π/2). <b>π/2</b>처럼 π를 붙여 써도 됩니다.</li>
          <li><b>생각해 보기</b> 이차함수 y = a(x − p)² + q에서 p, q를 바꾸면 그래프가 평행이동하고, a를 바꾸면 폭과 방향이 바뀝니다. 목표 점 두 개를 동시에 지나려면 꼭짓점을 어디에 두어야 할까요?</li>
          <li><b>컴퓨터 전략</b> 컴퓨터는 깔끔한 계수 후보 수천 개를 모두 시험해 점수를 셉니다. ‘어려움’은 언제나 가장 좋은 식을, ‘보통’과 ‘쉬움’은 조금 덜 좋은 식을 고릅니다.</li>
        </ul>
      </details>
    </section>
  `;
}

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const initial = (name) => Array.from(String(name).trim())[0] || "?";

// 삼각함수 판의 x 눈금 (격자 한 칸 = π/4)
function piLabel(gx) {
  if (gx === 0) return "0";
  const g = (a, b) => (b ? g(b, a % b) : a);
  const k = g(Math.abs(gx), 4);
  const n = gx / k;
  const d = 4 / k;
  const num = Math.abs(n) === 1 ? "π" : `${Math.abs(n)}π`;
  return `${n < 0 ? "−" : ""}${num}${d === 1 ? "" : `/${d}`}`;
}
const numLabel = (n) => (n < 0 ? `−${-n}` : `${n}`);

export function mount(root, { backToCatalog, goHome } = {}) {
  const $ = (name) => root.querySelector(`[data-gt="${name}"]`);
  const canvas = $("canvas");
  const ctx = canvas.getContext("2d");
  let game = null;
  let settings = null;
  let aiTimer = null;
  let anim = null; // { start, raf }
  let family = null;
  let inputs = {}; // family → { key: text } (지금 차례인 사람의 입력)
  let slots = []; // 사람마다 { family, inputs }
  let shownTurn = null;
  let hoverPt = null;
  let geom = null;
  let previewMove = null;

  const tag = (p) => `<b class="gt-p-${COLORS[p]}">${esc(game.players[p].name)}</b>`;
  const aiTurn = () => game && !game.finished && isComputer(game);
  const drawing = () => anim !== null;

  function showScreen(screen, scroll = true) {
    root.querySelectorAll("[data-screen]").forEach((el) => { el.hidden = el.dataset.screen !== screen; });
    root.querySelector('[data-nav="setup"]').hidden = screen === "setup";
    if (scroll) root.scrollIntoView({ block: "start" });
  }

  function syncSetup() {
    const count = Number($("count").value);
    root.querySelectorAll("[data-gt-slot]").forEach((el) => { el.hidden = Number(el.dataset.gtSlot) >= count; });
    $("bonus").disabled = count === 1;
  }

  function stopTimers() {
    clearTimeout(aiTimer);
    aiTimer = null;
    if (anim) cancelAnimationFrame(anim.raf);
    anim = null;
  }

  // ── 캔버스 ──────────────────────────────────────────
  function layout() {
    const { board } = game;
    const width = $("wrap").clientWidth || 600;
    const pad = 30;
    const cell = (width - pad * 2) / (board.gxMax * 2);
    const height = Math.round(cell * board.gyMax * 2 + pad * 2);
    const dpr = window.devicePixelRatio || 1;
    canvas.style.height = `${height}px`;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    geom = { width, height, pad, cell };
  }

  const px = (gx) => geom.pad + (gx + game.board.gxMax) * geom.cell;
  const py = (gy) => geom.pad + (game.board.gyMax - gy) * geom.cell;

  function drawGrid() {
    const { board } = game;
    const { width, height, pad, cell } = geom;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#fffdf8";
    ctx.fillRect(pad, pad, width - pad * 2, height - pad * 2);
    ctx.lineWidth = 1;
    for (let gx = -board.gxMax; gx <= board.gxMax; gx += 1) {
      ctx.strokeStyle = gx === 0 ? "#2b3138" : "#ebe6da";
      ctx.lineWidth = gx === 0 ? 1.6 : 1;
      ctx.beginPath(); ctx.moveTo(px(gx), pad); ctx.lineTo(px(gx), height - pad); ctx.stroke();
    }
    for (let gy = -board.gyMax; gy <= board.gyMax; gy += 1) {
      ctx.strokeStyle = gy === 0 ? "#2b3138" : "#ebe6da";
      ctx.lineWidth = gy === 0 ? 1.6 : 1;
      ctx.beginPath(); ctx.moveTo(pad, py(gy)); ctx.lineTo(width - pad, py(gy)); ctx.stroke();
    }
    ctx.fillStyle = "#7b7f86";
    ctx.font = `${cell < 26 ? 9 : 11}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const trig = board.id === "trig";
    for (let gx = -board.gxMax; gx <= board.gxMax; gx += 1) {
      if (gx === 0 || gx % 2) continue;
      ctx.fillText(trig ? piLabel(gx) : numLabel(gx), px(gx), py(0) + 4);
    }
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let gy = -board.gyMax; gy <= board.gyMax; gy += 1) {
      if (gy === 0 || (board.gyMax > 5 && gy % 2)) continue;
      ctx.fillText(numLabel(gy), px(0) - 5, py(gy));
    }
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText("O", px(0) - 12, py(0) + 3);
    ctx.font = "italic 13px Georgia, serif";
    ctx.fillStyle = "#2b3138";
    ctx.fillText("x", width - pad + 6, py(0) - 8);
    ctx.fillText("y", px(0) + 6, pad - 22);
  }

  // 그리기용 표본: 정의역 경계(로그의 점근선) 근처를 더 촘촘히
  function curvePoints(fn) {
    const { board } = game;
    const n = SAMPLES;
    const f = (gx) => { const y = fn(gx * board.xUnit); return Number.isFinite(y) ? y : NaN; };
    const pts = [];
    let prev = null;
    for (let i = 0; i <= n; i += 1) {
      const gx = -board.gxMax + (2 * board.gxMax * i) / n;
      const y = f(gx);
      if (prev && Number.isNaN(prev[1]) !== Number.isNaN(y)) {
        // 정의되는 쪽(d)과 안 되는 쪽(u) 사이 경계를 이분법으로 찾고, 경계 쪽으로 점을 촘촘히 더한다
        const entering = Number.isNaN(prev[1]);
        let u = entering ? prev[0] : gx;
        let d = entering ? gx : prev[0];
        for (let k = 0; k < 40; k += 1) { const mid = (u + d) / 2; if (Number.isNaN(f(mid))) u = mid; else d = mid; }
        const step = gx - prev[0];
        const ks = Array.from({ length: 24 }, (_, i) => (entering ? 24 - i : i + 1));
        for (const k of ks) {
          const t = d + (entering ? 1 : -1) * step * 2 ** -k;
          const v = f(t);
          if (!Number.isNaN(v) && t > prev[0] && t < gx) pts.push([t, v]);
        }
      }
      pts.push([gx, y]);
      prev = [gx, y];
    }
    return pts;
  }

  function strokeCurve(fn, { color, width = 2.5, alpha = 1, dash = null, clipX = null }) {
    const { board } = game;
    const { pad } = geom;
    const lim = board.gyMax + 40;
    ctx.save();
    ctx.beginPath();
    const right = clipX === null ? geom.width - pad : Math.min(geom.width - pad, clipX);
    ctx.rect(pad, pad, right - pad, geom.height - pad * 2);
    ctx.clip();
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = width;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath();
    let pen = false;
    let lastY = null;
    for (const [gx, y] of curvePoints(fn)) {
      if (Number.isNaN(y)) { pen = false; continue; }
      const cy = Math.max(-lim, Math.min(lim, y));
      if (pen && Math.abs(cy - lastY) > board.gyMax * 6) pen = false;
      if (pen) ctx.lineTo(px(gx), py(cy)); else ctx.moveTo(px(gx), py(cy));
      pen = true;
      lastY = cy;
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawStar(x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const rr = i % 2 ? r * 0.45 : r;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a));
    }
    ctx.closePath();
  }

  function drawPoints(preview) {
    const { cell } = geom;
    const lastHits = new Set(!drawing() && game.last?.ok ? game.last.hits : []);
    const previewHits = new Set(preview?.ok ? preview.hits : []);
    const blocked = new Set(!drawing() && game.last && !game.last.ok ? game.last.blocked : []);
    const previewBlocked = new Set(preview ? preview.blocked : []);
    game.obstacles.forEach((o, i) => {
      const s = cell * OBSTACLE_R * 2;
      const x = px(o.gx);
      const y = py(o.gy);
      ctx.fillStyle = "#2b3138";
      ctx.beginPath();
      ctx.roundRect(x - s / 2, y - s / 2, s, s, Math.max(2, s * 0.18));
      ctx.fill();
      if (blocked.has(i) || previewBlocked.has(i)) {
        ctx.strokeStyle = "#e5483a";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(x - s / 2 - 3, y - s / 2 - 3, s + 6, s + 6, 4);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - s * 0.28, y - s * 0.28); ctx.lineTo(x + s * 0.28, y + s * 0.28);
        ctx.moveTo(x + s * 0.28, y - s * 0.28); ctx.lineTo(x - s * 0.28, y + s * 0.28);
        ctx.stroke();
      }
    });
    game.targets.forEach((t, i) => {
      const x = px(t.gx);
      const y = py(t.gy);
      // 그리는 중에는 이번 그래프가 차지할 점을 아직 빈 점으로
      const owner = drawing() && game.last?.ok && game.last.hits.includes(i) ? null : t.owner;
      const r = Math.max(5, cell * 0.24) * (t.value === 2 ? 1.25 : 1);
      if (lastHits.has(i) || previewHits.has(i)) {
        ctx.fillStyle = "rgba(226, 164, 43, 0.28)";
        ctx.beginPath(); ctx.arc(x, y, r + 7, 0, Math.PI * 2); ctx.fill();
      }
      if (t.value === 2) drawStar(x, y, r * 1.25);
      else { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); }
      ctx.fillStyle = owner === null ? (t.value === 2 ? "#fff3cf" : "#fff") : HEX[owner];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = owner === null ? (t.value === 2 ? "#d39a1f" : "#5d636b") : "#fff";
      ctx.stroke();
    });
  }

  function drawCrossings() {
    if (drawing() || !game.last?.ok || !game.last.bonus) return;
    game.last.crossings.forEach(([gx, y], i) => {
      ctx.strokeStyle = i < BONUS_CAP ? "#e2a42b" : "#b9b3a6";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(px(gx), py(y), 6, 0, Math.PI * 2); ctx.stroke();
    });
  }

  function drawHover() {
    if (!hoverPt) return;
    const x = px(hoverPt.gx);
    const y = py(hoverPt.gy);
    ctx.strokeStyle = "rgba(35, 100, 170, .45)";
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(x, py(0)); ctx.lineTo(x, y); ctx.lineTo(px(0), y); ctx.stroke();
    ctx.setLineDash([]);
  }

  function draw(progress = 1) {
    if (!game || !geom) return;
    drawGrid();
    drawHover();
    const lastIndex = game.graphs.length - 1;
    game.graphs.forEach((g, i) => {
      const isLast = i === lastIndex;
      if (!g.ok && !isLast) return;
      const recent = game.graphs.slice(i + 1).every((h) => h.player !== g.player);
      const opts = g.ok
        ? { color: HEX[g.player], width: isLast ? 3.2 : recent ? 2.6 : 2, alpha: isLast || recent ? 1 : 0.45 }
        : { color: "#9c968a", width: 2.4, dash: [7, 6], alpha: 0.9 };
      if (isLast && progress < 1) opts.clipX = geom.pad + (geom.width - geom.pad * 2) * progress;
      strokeCurve(makeFn(g.move), opts);
    });
    let preview = null;
    if (previewMove) {
      preview = evaluateMove(game, previewMove, { withCrossings: false });
      strokeCurve(makeFn(previewMove), { color: HEX[game.turn], width: 2.4, dash: [8, 6], alpha: 0.85 });
    }
    drawPoints(preview);
    drawCrossings();
  }

  function animateLast() {
    if (anim) cancelAnimationFrame(anim.raf);
    anim = { start: performance.now(), raf: 0 };
    const step = (now) => {
      const t = Math.min(1, (now - anim.start) / DRAW_MS);
      if (t < 1) { draw(1 - (1 - t) ** 2); anim.raf = requestAnimationFrame(step); return; }
      anim = null;
      update();
    };
    anim.raf = requestAnimationFrame(step);
    renderControls();
  }

  // ── 입력 ────────────────────────────────────────────
  function readMove() {
    const fam = FAMILIES[family];
    const params = {};
    for (const p of fam.params) {
      const text = inputs[family][p.key];
      const r = parseRational(text, { pi: p.pi });
      if (!r) return { error: String(text ?? "").trim() === "" ? `${p.label}에 수를 넣으세요.` : `${p.label}: '${esc(text)}'는 읽을 수 없는 수입니다. (예: 2, −3, 1/2, 0.5)` };
      params[p.key] = r;
    }
    const move = { family, params };
    const error = validateMove(move);
    return error ? { error } : { move };
  }

  function renderInputs() {
    const fams = UNITS[game.unit].families;
    $("tabs").innerHTML = fams.length > 1
      ? fams.map((f) => `<button type="button" role="tab" class="gt-tab ${f === family ? "is-on" : ""}" aria-selected="${f === family}" data-family="${f}">${FAMILIES[f].label}</button>`).join("")
      : "";
    const fam = FAMILIES[family];
    $("shape").textContent = fam.shape;
    $("params").innerHTML = fam.params.map((p) => `
      <label class="gt-param">
        <span class="gt-param-name">${p.label}</span>
        <span class="gt-param-box"><input data-param="${p.key}" value="${esc(inputs[family][p.key])}" inputmode="text" autocomplete="off" spellcheck="false">${p.suffix ? `<em>${p.suffix}</em>` : ""}</span>
        <small>${p.hint}</small>
      </label>`).join("");
    refreshFormula();
  }

  function refreshFormula() {
    const { move, error } = readMove();
    $("formula").innerHTML = move ? formatMove(move) : `<span class="gt-muted">${FAMILIES[family].shape}</span>`;
    $("error").innerHTML = error && !aiTurn() ? error : "";
    previewMove = (practice(root) && settings.preview) && move && !aiTurn() && !game.finished && !drawing() ? move : null;
    $("draw").disabled = !move || aiTurn() || game.finished || drawing();
  }

  function useSlot(p) {
    shownTurn = p;
    ({ family, inputs } = slots[p]);
    renderInputs();
  }

  function setInputsFromMove(move) {
    slots[game.turn].family = move.family;
    slots[game.turn].inputs[move.family] = Object.fromEntries(Object.entries(move.params).map(([k, r]) => [k, ratInput(r)]));
    useSlot(game.turn);
  }

  function resetInputs() {
    const fams = UNITS[game.unit].families;
    slots = game.players.map(() => ({
      family: fams[0],
      inputs: Object.fromEntries(fams.map((f) => [f, Object.fromEntries(FAMILIES[f].params.map((p) => [p.key, p.def]))]))
    }));
    shownTurn = null;
  }

  // ── 화면 갱신 ────────────────────────────────────────
  function renderScore() {
    $("score").style.setProperty("--gt-n", game.players.length);
    const wins = game.finished ? winners(game) : [];
    $("score").innerHTML = game.players.map((pl, p) => {
      const owned = game.targets.filter((t) => t.owner === p).length;
      return `
      <div class="gt-player is-${COLORS[p]} ${!game.finished && game.turn === p ? "is-turn" : ""} ${wins.includes(p) ? "is-winner" : ""}">
        <span class="gt-player-mark">${esc(initial(pl.name))}</span>
        <div class="gt-player-body">
          <div class="gt-player-name">${esc(pl.name)} <small>${TYPE_LABEL[pl.type]}</small></div>
          <div class="gt-player-sub">목표 점 ${owned}개</div>
        </div>
        <b class="gt-player-score">${pl.score}</b>
      </div>`;
    }).join("");
  }

  function lastText(last) {
    const who = tag(last.player);
    const formula = `<span class="gt-f">${formatMove(last.move)}</span>`;
    if (!last.ok) return `${who} ${formula}<br><span class="gt-bad">장애물에 부딪혔습니다!</span> 이번 차례는 0점입니다.`;
    const parts = [];
    if (last.hits.length) parts.push(`목표 점 ${last.hits.length}개 <b>+${last.targetPoints}</b>`);
    if (last.bonus) parts.push(`교점 ${last.crossings.length}개 <b>+${last.bonus}</b>${last.crossings.length > BONUS_CAP ? ` (최대 ${BONUS_CAP})` : ""}`);
    return `${who} ${formula}<br>${parts.length ? `${parts.join(" · ")} → <b>${last.points}점</b>` : "지나간 목표 점이 없습니다. 0점"}`;
  }

  function statusText() {
    if (game.finished) {
      const w = winners(game);
      if (game.players.length === 1) return `게임 끝! ${tag(0)}의 점수는 <b>${game.players[0].score}점</b>입니다.`;
      return w.length > 1 ? `게임 끝! ${w.map(tag).join(", ")} 공동 1등입니다.` : `게임 끝! ${tag(w[0])}의 승리입니다.`;
    }
    const round = `<span class="gt-round">${currentRound(game)} / ${game.rounds} 라운드</span>`;
    if (drawing()) return `${round} 그래프를 그리는 중…`;
    if (aiTurn()) return `${round} ${tag(game.turn)}가 식을 고르는 중…`;
    return `${round} ${tag(game.turn)}의 차례입니다. 식을 정해 그래프를 그리세요.`;
  }

  function renderLog() {
    const items = game.log.map((e) => `<li><b class="gt-p-${COLORS[e.player]}">${esc(game.players[e.player].name)}</b> <span class="gt-f">${formatMove(e.move)}</span> ${e.ok ? `<em>${e.points ? `+${e.points}` : "0"}</em>` : '<em class="is-bad">장애물</em>'}</li>`);
    $("log").innerHTML = items.join("") || '<li class="gt-muted gt-empty">아직 그린 그래프가 없습니다.</li>';
    $("log").scrollTop = $("log").scrollHeight;
  }

  function renderControls() {
    const busy = drawing();
    $("draw").hidden = game.finished;
    root.querySelectorAll("[data-param], [data-family]").forEach((el) => { el.disabled = aiTurn() || game.finished || busy; });
    $("status").innerHTML = statusText();
    refreshFormula();
  }

  function renderFinal() {
    $("final").hidden = !game.finished;
    if (!game.finished) return;
    const w = winners(game);
    const left = remainingTargets(game);
    if (game.players.length === 1) {
      const total = game.targets.reduce((s, t) => s + t.value, 0);
      $("final-title").innerHTML = `${game.players[0].score}점`;
      $("final-text").textContent = `목표 점 ${game.targets.length - left}/${game.targets.length}개 차지 · 판 전체 ${total}점 중 · ${game.rounds}번의 그래프`;
    } else {
      $("final-title").innerHTML = w.length > 1 ? "무승부!" : `${tag(w[0])} 승리!`;
      $("final-text").textContent = `${game.players.map((p) => `${p.name} ${p.score}점`).join(" · ")}${left ? ` · 남은 목표 점 ${left}개` : " · 목표 점을 모두 차지했습니다"}`;
    }
  }

  function update() {
    if (game.finished) { const w = winners(game); report(root, w.length > 1 ? 'draw' : w[0] === 0 ? 'win' : 'loss', game.players[0].score); }
    if (!drawing() && shownTurn !== game.turn) useSlot(game.turn);
    renderScore();
    $("badge").textContent = `${UNITS[game.unit].label} · ${game.players.length}인`;
    $("last").hidden = !game.last;
    if (game.last) $("last").innerHTML = lastText(game.last);
    renderLog();
    renderFinal();
    renderControls();
    draw();
    scheduleAi();
  }

  function scheduleAi() {
    clearTimeout(aiTimer);
    aiTimer = null;
    if (!aiTurn() || drawing()) return;
    const level = game.players[game.turn].type;
    aiTimer = setTimeout(() => {
      aiTimer = null;
      const move = chooseMove(game, level);
      if (!move) { // 그릴 식이 없으면 장애물 없는 수평선으로 넘김(거의 일어나지 않음)
        commit({ family: UNITS[game.unit].families[0], params: Object.fromEntries(FAMILIES[UNITS[game.unit].families[0]].params.map((p) => [p.key, parseRational(p.def)])) });
        return;
      }
      setInputsFromMove(move);
      commit(move);
    }, AI_THINK_MS);
  }

  function commit(move) {
    game = playMove(game, move);
    previewMove = null;
    renderScore();
    animateLast();
  }

  function startGame(reuse = false) {
    stopTimers();
    if (!reuse) {
      const count = Number($("count").value);
      const players = Array.from({ length: count }, (_, i) => {
        const type = $(`type${i}`).value;
        return { name: $(`name${i}`).value.trim() || (type === "human" ? `플레이어 ${i + 1}` : `컴퓨터 ${i + 1}`), type };
      });
      settings = {
        players,
        unit: $("unit").value,
        rounds: Number($("rounds").value),
        obstacles: Number($("obstacles").value),
        first: $("first").value,
        bonus: $("bonus").checked,
        preview: $("preview").checked
      };
    }
    const first = settings.first === "random" ? Math.floor(Math.random() * settings.players.length) : 0;
    game = createGame({ ...settings, first });
    game.last = null;
    hoverPt = null;
    resetInputs();
    showScreen("play", !reuse);
    layout();
    update();
  }

  // ── 이벤트 ──────────────────────────────────────────
  $("count").addEventListener("change", syncSetup);
  syncSetup();
  $("start").addEventListener("click", () => startGame(false));
  $("again").addEventListener("click", () => startGame(true));
  $("restart").addEventListener("click", () => { stopTimers(); showScreen("setup"); });
  $("tabs").addEventListener("click", (event) => {
    const button = event.target.closest("[data-family]");
    if (!button || button.disabled) return;
    family = button.dataset.family;
    slots[game.turn].family = family;
    renderInputs();
    draw();
  });
  $("params").addEventListener("input", (event) => {
    const input = event.target.closest("[data-param]");
    if (!input) return;
    inputs[family][input.dataset.param] = input.value;
    refreshFormula();
    if ((practice(root) && settings.preview)) draw();
  });
  const submit = () => {
    if (aiTurn() || game.finished || drawing()) return;
    const { move, error } = readMove();
    if (!move) { $("error").innerHTML = error; return; }
    commit(move);
  };
  $("draw").addEventListener("click", submit);
  $("params").addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); submit(); } });

  canvas.addEventListener("mousemove", (event) => {
    if (!game || !geom) return;
    const rect = canvas.getBoundingClientRect();
    const gx = Math.round((event.clientX - rect.left - geom.pad) / geom.cell - game.board.gxMax);
    const gy = Math.round(game.board.gyMax - (event.clientY - rect.top - geom.pad) / geom.cell);
    const inside = Math.abs(gx) <= game.board.gxMax && Math.abs(gy) <= game.board.gyMax;
    const next = inside ? { gx, gy } : null;
    if (next?.gx === hoverPt?.gx && next?.gy === hoverPt?.gy) return;
    hoverPt = next;
    const coord = $("coord");
    coord.hidden = !hoverPt;
    if (hoverPt) {
      const t = game.targets.find((p) => p.gx === gx && p.gy === gy);
      const o = game.obstacles.some((p) => p.gx === gx && p.gy === gy);
      const xs = game.board.id === "trig" ? piLabel(gx) : numLabel(gx);
      coord.textContent = `(${xs}, ${numLabel(gy)})${t ? (t.value === 2 ? " ★ 2점" : " 목표 점") : o ? " 장애물" : ""}`;
      coord.style.left = `${px(gx)}px`;
      coord.style.top = `${py(gy)}px`;
    }
    if (!drawing()) draw();
  });
  canvas.addEventListener("mouseleave", () => { hoverPt = null; $("coord").hidden = true; if (game && !drawing()) draw(); });

  const ro = new ResizeObserver(() => { if (game && !root.querySelector('[data-screen="play"]').hidden) { layout(); if (!drawing()) draw(); } });
  ro.observe($("wrap"));

  root.querySelector(".game-nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-nav]");
    if (!button) return;
    stopTimers();
    if (button.dataset.nav === "setup") showScreen("setup");
    else if (button.dataset.nav === "playground") backToCatalog?.();
    else goHome?.();
  });
  showScreen("setup", false);

  return () => { stopTimers(); ro.disconnect(); };
}
