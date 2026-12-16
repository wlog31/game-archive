import { practice, report } from "../../runtime.js";
import {
  BOARDS, FLEET, aiShot, TURN_LIMIT, matchWinner, canPlace, createSide, curveSegments, fireAt, hitCount, inBoard, key, laserPoints,
  parseExpression, parseRelation, polarToPoint, randomFleet, regionPoints, shipCellTotal, shipCells, isSunk, sonarCount
} from "./engine.js";

export const meta = {
  id: "battleship",
  category: "arcade",
  type: "games",
  title: "좌표 해전",
  summary: "좌표·극좌표 포격, 함수 그래프 레이저, 연립부등식 탐지기를 활용해 각자 10번 안에 더 많은 배 칸을 맞히면 이기는 좌표 해전.",
  mark: "🚢",
  hash: "#battleship",
  stylesheet: "./games/items/battleship/style.css",
  standalone: "./games/items/battleship/standalone.html"
};

const MODE_LABEL = { solo: "혼자 작전", ai: "컴퓨터와 해전", duel: "둘이 해전" };
const LEVEL_LABEL = { easy: "쉬움", normal: "보통", hard: "어려움" };
const WEAPONS = [
  { id: "point", label: "좌표 포격", icon: "🎯" },
  { id: "polar", label: "극좌표 포격", icon: "🧭" },
  { id: "laser", label: "그래프 레이저", icon: "⚡" },
  { id: "sonar", label: "부등식 탐지기", icon: "📡" }
];
const LASER_EXAMPLES = ["y = 2x + 1", "y = -x + 7", "x = 4", "y = (x - 3)^2", "y = 1/2 x + 3", "x^2 + y^2 = 25"];
const SONAR_EXAMPLES = ["y > x", "x + y <= 6", "x >= 5", "y < -2x + 9", "x^2 + y^2 < 16"];

const S = 40;   // 격자 간격(px)
const M = 30;   // 여백
let svgSeq = 0;

const esc = (text) => String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const num = (n) => (n < 0 ? `−${-n}` : `${n}`);
const pt = ([x, y]) => `(${num(x)}, ${num(y)})`;
const ptList = (pts, max = 14) => (pts.length ? pts.slice(0, max).map(pt).join(", ") + (pts.length > max ? ` 외 ${pts.length - max}개` : "") : "없음");
const fmt = (v) => {
  const r = Math.round(v * 100) / 100;
  return num(Object.is(r, -0) ? 0 : r);
};

// ---------------- 보드 그리기 ----------------
function boardSvg(board, { ships = [], shots = new Map(), showShips = "all", interactive = false, overlay = null, ghost = null, rings = [], small = false, label = "" } = {}) {
  const { lo, hi } = board;
  const n = hi - lo + 1;
  const W = 2 * M + n * S;
  const px = (x) => M + (x - lo + 0.5) * S;
  const py = (y) => M + (hi - y + 0.5) * S;
  const id = `bsclip${(svgSeq += 1)}`;
  const parts = [];
  parts.push(`<defs><clipPath id="${id}"><rect x="${M}" y="${M}" width="${n * S}" height="${n * S}" rx="10"/></clipPath>
    <marker id="${id}a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#2f4b66"/></marker></defs>`);
  parts.push(`<rect class="bs-sea" x="${M}" y="${M}" width="${n * S}" height="${n * S}" rx="10"/>`);
  // 탐지 영역
  if (overlay?.region) {
    parts.push(`<g clip-path="url(#${id})">${overlay.region.map(([x, y]) => `<rect class="bs-region" x="${px(x) - S / 2}" y="${py(y) - S / 2}" width="${S}" height="${S}"/>`).join("")}</g>`);
  }
  // 격자선과 축
  for (let v = lo; v <= hi; v += 1) {
    parts.push(`<line class="bs-grid" x1="${px(v)}" y1="${M + 4}" x2="${px(v)}" y2="${M + n * S - 4}"/>`);
    parts.push(`<line class="bs-grid" x1="${M + 4}" y1="${py(v)}" x2="${M + n * S - 4}" y2="${py(v)}"/>`);
    if (!small || v % 2 === 0 || v === hi) {
      parts.push(`<text class="bs-tick" x="${px(v)}" y="${M + n * S + 16}" text-anchor="middle">${num(v)}</text>`);
      parts.push(`<text class="bs-tick" x="${M - 8}" y="${py(v) + 4}" text-anchor="end">${num(v)}</text>`);
    }
  }
  if (lo <= 0 && hi >= 0) {
    parts.push(`<line class="bs-axis" x1="${M + 2}" y1="${py(0)}" x2="${M + n * S - 2}" y2="${py(0)}" marker-end="url(#${id}a)"/>`);
    parts.push(`<line class="bs-axis" x1="${px(0)}" y1="${M + n * S - 2}" x2="${px(0)}" y2="${M + 2}" marker-end="url(#${id}a)"/>`);
    parts.push(`<text class="bs-axis-label" x="${M + n * S - 6}" y="${py(0) - 7}" text-anchor="end">x</text><text class="bs-axis-label" x="${px(0) + 7}" y="${M + 14}">y</text>`);
  }
  // 배
  const shipShape = (s, cls) => {
    const xs = s.cells.map(([x]) => px(x));
    const ys = s.cells.map(([, y]) => py(y));
    const r = S * 0.36;
    return `<rect class="bs-ship ${cls}" x="${Math.min(...xs) - r}" y="${Math.min(...ys) - r}" width="${Math.max(...xs) - Math.min(...xs) + 2 * r}" height="${Math.max(...ys) - Math.min(...ys) + 2 * r}" rx="${r}"><title>${esc(s.name)} (${s.len}칸)</title></rect>`;
  };
  const sunkOf = (s) => s.cells.every(([x, y]) => shots.get(key(x, y)) === "hit");
  ships.forEach((s) => {
    const sunk = sunkOf(s);
    if (showShips === "all") parts.push(shipShape(s, sunk ? "is-sunk" : ""));
    else if (sunk) parts.push(shipShape(s, "is-sunk"));
    else if (showShips === "reveal") parts.push(shipShape(s, "is-revealed"));
  });
  if (ghost) parts.push(`<rect class="bs-ghost ${ghost.ok ? "" : "is-bad"}" ${(() => {
    const cells = ghost.cells.filter(([x, y]) => inBoard(board, x, y));
    if (!cells.length) return 'width="0" height="0"';
    const xs = cells.map(([x]) => px(x)); const ys = cells.map(([, y]) => py(y)); const r = S * 0.36;
    return `x="${Math.min(...xs) - r}" y="${Math.min(...ys) - r}" width="${Math.max(...xs) - Math.min(...xs) + 2 * r}" height="${Math.max(...ys) - Math.min(...ys) + 2 * r}" rx="${r}"`;
  })()}/>`);
  // 레이저 곡선
  if (overlay?.curve) {
    const d = overlay.curve.map((line) => line.map(([x, y], i) => `${i ? "L" : "M"}${px(x).toFixed(1)} ${py(y).toFixed(1)}`).join("")).join("");
    parts.push(`<g clip-path="url(#${id})"><path class="bs-curve ${overlay.fired ? "is-fired" : ""}" d="${d}"/></g>`);
  }
  if (overlay?.polar) {
    const { x, y, exact } = overlay.polar;
    if (lo <= 0 && hi >= 0) parts.push(`<line class="bs-polar-ray" x1="${px(0)}" y1="${py(0)}" x2="${px(x)}" y2="${py(y)}"/>`);
    parts.push(`<g class="bs-polar-dot ${exact ? "" : "is-off"}"><circle cx="${px(x)}" cy="${py(y)}" r="7"/><line x1="${px(x) - 11}" y1="${py(y)}" x2="${px(x) + 11}" y2="${py(y)}"/><line x1="${px(x)}" y1="${py(y) - 11}" x2="${px(x)}" y2="${py(y) + 11}"/></g>`);
  }
  // 격자점과 포격 표시
  for (let y = lo; y <= hi; y += 1) {
    for (let x = lo; x <= hi; x += 1) {
      const st = shots.get(key(x, y));
      const cx = px(x);
      const cy = py(y);
      if (st === "hit") {
        const r = S * 0.24;
        parts.push(`<g class="bs-hit"><circle cx="${cx}" cy="${cy}" r="${S * 0.3}"/><path d="M${cx - r / 1.5} ${cy - r / 1.5}L${cx + r / 1.5} ${cy + r / 1.5}M${cx + r / 1.5} ${cy - r / 1.5}L${cx - r / 1.5} ${cy + r / 1.5}"/></g>`);
      } else if (st === "miss") {
        parts.push(`<circle class="bs-miss" cx="${cx}" cy="${cy}" r="${S * 0.16}"/>`);
      } else {
        parts.push(`<circle class="bs-dot" cx="${cx}" cy="${cy}" r="${small ? 2.2 : 2.8}"/>`);
      }
    }
  }
  (overlay?.points || []).forEach(([x, y]) => parts.push(`<circle class="bs-path-point ${overlay.fired ? "is-fired" : ""}" cx="${px(x)}" cy="${py(y)}" r="${S * 0.42}"/>`));
  rings.forEach(([x, y]) => parts.push(`<circle class="bs-ring" cx="${px(x)}" cy="${py(y)}" r="${S * 0.46}"/>`));
  if (interactive) {
    for (let y = lo; y <= hi; y += 1) {
      for (let x = lo; x <= hi; x += 1) parts.push(`<circle class="bs-hitbox" data-x="${x}" data-y="${y}" cx="${px(x)}" cy="${py(y)}" r="${S / 2}"><title>${pt([x, y])}</title></circle>`);
    }
  }
  return `<svg class="bs-board ${small ? "is-small" : ""} ${interactive ? "is-interactive" : ""}" viewBox="0 0 ${W} ${W}" role="img" aria-label="${esc(label)}">${parts.join("")}</svg>`;
}

export function render() {
  return `
    <section class="battleship playground-content-page is-active" aria-labelledby="battleshipTitle">
      <header class="bs-header">
        <div><p class="eyebrow">Coordinate Naval Battle</p><strong class="bs-brand">MATHVERSE <span>MATH PLAY</span></strong></div>
        <div class="bs-header-actions"><nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">매스버스 놀이터</button><button class="secondary small-button" data-nav="home" type="button">홈</button></nav><span class="bs-badge" data-bs="badge">좌표 해전</span></div>
      </header>

      <div data-screen="setup">
        <section class="bs-intro">
          <p class="eyebrow">격자점 위의 숨은 함대</p>
          <h1 id="battleshipTitle">좌표 <span>해전</span></h1>
          <p>좌표평면의 격자점 위에 함대 5척(항공모함 5칸, 전함 4칸, 순양함·잠수함 3칸, 구축함 2칸)이 가로 또는 세로로 숨어 있습니다. <b>좌표 (x, y)</b>나 <b>극좌표 (r, θ)</b>로 한 점을 포격하고, <b>함수 그래프 레이저</b>로 그래프가 지나는 격자점을 한꺼번에 쓸어 버리고, <b>연립부등식 탐지기</b>로 영역 안에 배가 몇 칸 있는지 알아내세요. <b>각자 10번의 작전으로 더 많은 배 칸을 맞히면 승리</b>하며, 명중 수가 같으면 무승부입니다.</p>
        </section>

        <section class="bs-panel bs-setup">
          <h2>게임 방식</h2>
          <div class="bs-modes" role="radiogroup" aria-label="게임 방식">
            <label class="bs-mode"><input type="radio" name="bs-mode" value="solo" checked><span><b>혼자 작전</b><small>10번의 작전으로 최대한 많은 배 칸을 맞힙니다.</small></span></label>
            <label class="bs-mode"><input type="radio" name="bs-mode" value="ai"><span><b>컴퓨터와 해전</b><small>컴퓨터와 각자 10번씩 작전 후 명중 수를 겨룹니다.</small></span></label>
            <label class="bs-mode"><input type="radio" name="bs-mode" value="duel"><span><b>둘이 해전</b><small>한 화면에서 각자 10번씩 작전 후 명중 수가 많으면 승리.</small></span></label>
          </div>
          <div class="bs-fields">
            <label>바다(좌표 범위)<select data-bs="board">${Object.values(BOARDS).map((b) => `<option value="${b.id}">${b.label}</option>`).join("")}</select></label>
            <label>레이저 횟수<select data-bs="laser">${[0, 2, 3, 5].map((v) => `<option value="${v}" ${v === 3 ? "selected" : ""}>${v ? `${v}번` : "사용 안 함"}</option>`).join("")}</select></label>
            <label>탐지기 횟수<select data-bs="sonar">${[0, 2, 3, 5].map((v) => `<option value="${v}" ${v === 3 ? "selected" : ""}>${v ? `${v}번` : "사용 안 함"}</option>`).join("")}</select></label>
            <label>포격 입력<select data-bs="input"><option value="click" selected>보드 클릭 + 좌표 입력</option><option value="type">좌표 입력만 (클릭 금지)</option></select></label>
            <label>그래프 미리보기<select data-bs="preview"><option value="1" selected>켜기: 지나는 격자점 표시</option><option value="0">끄기: 스스로 계산(도전)</option></select></label>
            <label data-bs="level-field" hidden>컴퓨터 실력<select data-bs="level">${Object.entries(LEVEL_LABEL).map(([k, v]) => `<option value="${k}" ${k === "normal" ? "selected" : ""}>${v}</option>`).join("")}</select></label>
          </div>
          <div class="bs-fields" data-bs="duel-fields" hidden>
            <label>플레이어 1<input data-bs="name0" maxlength="10" value="플레이어 1"></label>
            <label>플레이어 2<input data-bs="name1" maxlength="10" value="플레이어 2"></label>
          </div>
          <p class="bs-muted" data-bs="space"></p>
          <button class="primary" data-bs="start" type="button">출항 →</button>
        </section>
      </div>

      <section data-screen="place" hidden>
        <section class="bs-panel bs-place">
          <p class="eyebrow" data-bs="place-eyebrow">함대 배치</p>
          <h2 data-bs="place-title">함대를 배치하세요</h2>
          <p class="bs-muted">배를 고른 뒤 격자점을 누르면 그 점에서 <b>오른쪽(x 증가)</b> 또는 <b>위쪽(y 증가)</b>으로 놓입니다. 놓인 배를 누르면 다시 들어 올립니다. R 키: 방향 바꾸기.</p>
          <div class="bs-place-layout">
            <div data-bs="place-board"></div>
            <div class="bs-place-side">
              <div class="bs-ship-list" data-bs="ship-list"></div>
              <p class="bs-muted" data-bs="place-info"></p>
              <div class="bs-actions">
                <button class="secondary" data-bs="place-dir" type="button">방향: 가로 →</button>
                <button class="secondary" data-bs="place-random" type="button">무작위 배치</button>
                <button class="secondary" data-bs="place-clear" type="button">모두 지우기</button>
              </div>
              <button class="primary bs-wide" data-bs="place-ok" type="button">배치 완료 →</button>
            </div>
          </div>
        </section>
      </section>

      <section data-screen="pass" hidden>
        <section class="bs-panel bs-pass">
          <p class="eyebrow">화면 넘기기</p>
          <h2 data-bs="pass-title"></h2>
          <p class="bs-muted" data-bs="pass-text"></p>
          <button class="primary" data-bs="pass-ok" type="button">준비됐어요 →</button>
        </section>
      </section>

      <section data-screen="play" hidden>
        <div class="bs-stats" data-bs="stats"></div>
        <div class="bs-layout">
          <section class="bs-panel bs-main">
            <p class="bs-status" data-bs="status" role="status" aria-live="polite"></p>
            <div class="bs-board-head"><h2 data-bs="target-title">적의 바다</h2><span class="bs-readout" data-bs="readout"></span></div>
            <div class="bs-board-wrap" data-bs="target-board"></div>
            <div class="bs-controls" data-bs="controls">
              <div class="bs-tabs" role="tablist" data-bs="tabs"></div>
              <form class="bs-weapon" data-weapon="point">
                <div class="bs-inline"><label>x<input name="x" inputmode="numeric" autocomplete="off" placeholder="x"></label><label>y<input name="y" inputmode="numeric" autocomplete="off" placeholder="y"></label><button class="primary" type="submit">포격 🎯</button></div>
                <p class="bs-muted" data-bs="point-help"></p>
              </form>
              <form class="bs-weapon" data-weapon="polar" hidden>
                <div class="bs-inline"><label>r (거리)<input name="r" autocomplete="off" placeholder="예: 5, 2√2, sqrt(13)"></label><label>θ (도)<input name="t" autocomplete="off" placeholder="예: 45, 53.13"></label><button class="primary" type="submit">포격 🧭</button></div>
                <p class="bs-muted" data-bs="polar-preview">원점에서 각 θ 방향으로 r만큼 간 점 (r cos θ, r sin θ)을 포격합니다. 격자점에 떨어져야 해요.</p>
              </form>
              <form class="bs-weapon" data-weapon="laser" hidden>
                <div class="bs-inline"><label class="bs-grow">방정식<input name="eq" autocomplete="off" placeholder="예: y = 2x + 1"></label><button class="primary" type="submit">레이저 발사 ⚡</button></div>
                <div class="bs-chips" data-chips="laser">${LASER_EXAMPLES.map((e) => `<button type="button" class="bs-chip" data-fill="${esc(e)}">${esc(e)}</button>`).join("")}</div>
                <p class="bs-muted" data-bs="laser-preview"></p>
              </form>
              <form class="bs-weapon" data-weapon="sonar" hidden>
                <div class="bs-inline"><label class="bs-grow">부등식 1<input name="q1" autocomplete="off" placeholder="예: y > x + 2"></label><label class="bs-grow">부등식 2 (선택)<input name="q2" autocomplete="off" placeholder="예: x <= 5"></label><button class="primary" type="submit">탐지 📡</button></div>
                <div class="bs-chips" data-chips="sonar">${SONAR_EXAMPLES.map((e) => `<button type="button" class="bs-chip" data-fill="${esc(e)}">${esc(e)}</button>`).join("")}</div>
                <p class="bs-muted" data-bs="sonar-preview"></p>
              </form>
              <p class="bs-warn" data-bs="error" hidden></p>
            </div>
            <div class="bs-result" data-bs="handoff" hidden>
              <p data-bs="handoff-text"></p>
              <button class="primary" data-bs="handoff-ok" type="button">턴 마치고 넘기기 →</button>
            </div>
            <div class="bs-result" data-bs="final" hidden>
              <h3 data-bs="final-title"></h3>
              <p data-bs="final-text"></p>
              <div class="bs-actions">
                <button class="primary" data-bs="next" type="button">다시 하기 →</button>
                <button class="secondary" data-bs="restart" type="button">설정 바꾸기</button>
              </div>
            </div>
          </section>
          <aside class="bs-panel bs-side">
            <p class="eyebrow">작전 상황</p>
            <h3>적 함대</h3>
            <div class="bs-fleet" data-bs="fleet"></div>
            <div data-bs="own-wrap" hidden>
              <h3 data-bs="own-title">내 바다</h3>
              <div data-bs="own-board"></div>
              <div class="bs-fleet" data-bs="own-fleet"></div>
            </div>
            <h3>작전 기록</h3>
            <ol class="bs-log" data-bs="log"></ol>
          </aside>
        </div>
      </section>

      <details class="bs-rules">
        <summary>게임 규칙과 수학 이야기</summary>
        <ul>
          <li><b>함대</b> 항공모함(5), 전함(4), 순양함(3), 잠수함(3), 구축함(2) 다섯 척, 모두 17칸이 격자점 위에 가로(x 방향) 또는 세로(y 방향)로 놓입니다. 배끼리 겹칠 수는 없지만 붙어 있을 수는 있습니다.</li>
          <li><b>좌표 포격</b> 격자점 (x, y) 하나를 쏩니다. 배가 있으면 <span class="bs-key-hit">명중</span>, 없으면 <span class="bs-key-miss">빗나감</span>. 배의 모든 칸이 맞으면 <b>격침</b>되고 배 이름이 공개됩니다.</li>
          <li><b>극좌표 포격</b> 원점에서 거리 r, x축 양의 방향에서 잰 각 θ로 점을 지정합니다. (x, y) = (r cos θ, r sin θ). 예) (3, 4)는 r = 5, θ ≈ 53.13°, (2, 2)는 r = 2√2, θ = 45°. 계산한 점이 격자점이 아니면 발사되지 않습니다.</li>
          <li><b>그래프 레이저</b> 방정식의 그래프가 지나는 <b>모든 격자점</b>을 한 턴에 쏩니다. y = 2x + 1은 x가 정수일 때 y도 정수이므로 격자점을 많이 지나지만, y = ½x + 3은 x가 짝수일 때만 격자점을 지납니다. 이차함수 y = (x − 3)², 원 x² + y² = 25, 세로선 x = 4도 쓸 수 있습니다.</li>
          <li><b>부등식 탐지기</b> 부등식 1~2개가 나타내는 영역(연립부등식이면 두 영역의 공통부분) 안의 격자점을 조사해 <b>아직 맞히지 않은 배 칸의 개수</b>만 알려 줍니다. 위치는 알려 주지 않으니 영역을 나누어 가며 좁혀 보세요. 경계선 위의 점은 ≤, ≥일 때만 포함됩니다.</li>
          <li><b>승리 조건</b> 각자 10턴을 마친 뒤 명중한 배 칸 수가 많은 쪽이 이깁니다. 같으면 무승부이며, 먼저 함대를 모두 맞혀도 상대의 10턴까지 진행합니다. 혼자 작전은 10턴 동안의 명중 수를 기록합니다. 같은 칸은 중복 득점하지 않습니다.</li>
          <li><b>턴</b> 어떤 무기를 쓰든 한 번 사용이 한 턴입니다. 탐지기도 10턴 중 1턴을 사용하며 명중 점수는 없습니다. 레이저와 탐지기는 정해진 횟수만 쓸 수 있습니다. 이미 쏜 점, 격자점이 아닌 점, 격자점을 하나도 지나지 않는 그래프는 턴을 쓰지 않고 다시 입력합니다.</li>
          <li><b>확률로 보는 전략</b> 10×10 바다에서 17칸이 배이므로 아무 데나 쏘면 명중 확률은 17%. 가장 작은 배가 2칸이므로 (x + y)가 짝수인 점만 쏘아도 모든 배를 반드시 한 번은 맞힐 수 있습니다(체스판 전략). ‘어려움’ 컴퓨터는 남은 배가 놓일 수 있는 모든 경우를 세어 확률이 가장 높은 점을 쏩니다.</li>
        </ul>
      </details>
    </section>
  `;
}

export function mount(root, { backToCatalog, goHome } = {}) {
  const $ = (name) => root.querySelector(`[data-bs="${name}"]`);
  const form = (w) => root.querySelector(`form[data-weapon="${w}"]`);
  let settings = null;
  let board = BOARDS.q1;
  let game = null;
  let placing = null;
  let passNext = null;
  let weapon = "point";
  let aiTimer = null;
  let screen = "setup";

  function showScreen(name, scroll = true) {
    screen = name;
    root.querySelectorAll("[data-screen]").forEach((el) => { el.hidden = el.dataset.screen !== name; });
    root.querySelector('[data-nav="setup"]').hidden = name === "setup";
    if (scroll) root.scrollIntoView({ block: "start" });
  }

  // ---------- 설정 ----------
  function readSettings() {
    return {
      mode: root.querySelector('input[name="bs-mode"]:checked').value,
      board: $("board").value,
      laser: Number($("laser").value),
      sonar: Number($("sonar").value),
      click: $("input").value === "click",
      preview: $("preview").value === "1",
      level: $("level").value,
      names: [$("name0").value.trim() || "플레이어 1", $("name1").value.trim() || "플레이어 2"]
    };
  }

  function updateSetup() {
    const s = readSettings();
    $("duel-fields").hidden = s.mode !== "duel";
    $("level-field").hidden = s.mode !== "ai";
    const b = BOARDS[s.board];
    const n = (b.hi - b.lo + 1) ** 2;
    $("space").innerHTML = `격자점 ${n}개 중 배가 있는 점 17개 → 아무 데나 쏠 때 명중 확률 약 <b>${Math.round((17 / n) * 100)}%</b>. 좌표 범위: ${num(b.lo)} ≤ x ≤ ${b.hi}, ${num(b.lo)} ≤ y ≤ ${b.hi}`;
  }

  function newPlayer(name, kind) {
    return { name, kind, own: null, charges: { laser: settings.laser, sonar: settings.sonar }, turns: 0, fired: 0, hits: 0, overlay: null, rings: [], incoming: [] };
  }

  function startMatch() {
    settings = readSettings();
    board = BOARDS[settings.board];
    if (settings.mode === "solo") {
      game = { players: [newPlayer("나", "human"), newPlayer("컴퓨터", "fleet")], turn: 0, over: false, winner: null, log: [], waiting: false, handoff: false };
      game.players[1].own = createSide(board, randomFleet(board));
      beginPlay(true);
    } else if (settings.mode === "ai") {
      game = { players: [newPlayer("나", "human"), newPlayer("컴퓨터", "ai")], turn: 0, over: false, winner: null, log: [], waiting: false, handoff: false };
      game.players[1].own = createSide(board, randomFleet(board));
      openPlacement(0, () => beginPlay(true));
    } else {
      game = { players: [newPlayer(settings.names[0], "human"), newPlayer(settings.names[1], "human")], turn: 0, over: false, winner: null, log: [], waiting: false, handoff: false };
      openPass(`${settings.names[0]}님, 함대를 배치하세요`, `${settings.names[1]}님은 화면을 보지 마세요!`, () => openPlacement(0, () => {
        openPass(`${settings.names[1]}님, 함대를 배치하세요`, `${settings.names[0]}님은 화면을 보지 마세요!`, () => openPlacement(1, () => {
          openPass(`${settings.names[0]}님 차례로 해전을 시작합니다`, `${settings.names[1]}님은 화면을 보지 마세요!`, () => beginPlay(true));
        }));
      }));
    }
  }

  function badgeText() {
    const base = `${MODE_LABEL[settings.mode]} · ${board.hi - board.lo + 1}×${board.hi - board.lo + 1}`;
    return settings.mode === "ai" ? `${base} · ${LEVEL_LABEL[settings.level]}` : base;
  }

  // ---------- 화면 넘기기 ----------
  function openPass(title, text, next) {
    passNext = next;
    $("pass-title").textContent = title;
    $("pass-text").textContent = text;
    $("badge").textContent = badgeText();
    showScreen("pass");
  }

  // ---------- 배치 ----------
  function openPlacement(index, done) {
    placing = { index, ships: [], selected: 0, dir: "h", hover: null, done };
    const name = game.players[index].name;
    $("place-eyebrow").textContent = settings.mode === "duel" ? `${name}님의 함대` : "내 함대";
    $("place-title").textContent = settings.mode === "duel" ? `${name}님, 함대를 배치하세요` : "컴퓨터가 노릴 내 함대를 배치하세요";
    $("badge").textContent = badgeText();
    renderPlacement();
    showScreen("place");
  }

  function placingGhost() {
    if (!placing.hover || placing.selected === null) return null;
    const spec = FLEET[placing.selected];
    const cells = shipCells(placing.hover[0], placing.hover[1], spec.len, placing.dir);
    return { cells, ok: canPlace(board, placing.ships, cells) };
  }

  function renderPlacement() {
    $("place-board").innerHTML = boardSvg(board, { ships: placing.ships, interactive: true, ghost: placingGhost(), label: "함대 배치 보드" });
    $("ship-list").innerHTML = FLEET.map((spec, i) => {
      const placed = placing.ships.find((s) => s.id === spec.id);
      return `<button type="button" class="bs-ship-pick ${placing.selected === i ? "is-selected" : ""} ${placed ? "is-placed" : ""}" data-pick="${i}">
        <span class="bs-cells">${"<i></i>".repeat(spec.len)}</span><b>${spec.name}</b><small>${placed ? `${pt(placed.cells[0])}부터 ${placed.dir === "h" ? "가로" : "세로"}` : `${spec.len}칸`}</small></button>`;
    }).join("");
    $("place-dir").textContent = placing.dir === "h" ? "방향: 가로 →" : "방향: 세로 ↑";
    const left = FLEET.length - placing.ships.length;
    $("place-info").textContent = left ? `남은 배 ${left}척` : "모든 배를 배치했습니다.";
    $("place-ok").disabled = left > 0;
  }

  function placeAt(x, y) {
    const existing = placing.ships.find((s) => s.cells.some(([a, b]) => a === x && b === y));
    if (existing) {
      placing.ships = placing.ships.filter((s) => s !== existing);
      placing.selected = FLEET.findIndex((f) => f.id === existing.id);
      placing.dir = existing.dir;
      renderPlacement();
      return;
    }
    if (placing.selected === null) return;
    const spec = FLEET[placing.selected];
    const cells = shipCells(x, y, spec.len, placing.dir);
    if (!canPlace(board, placing.ships, cells)) return;
    placing.ships.push({ ...spec, cells, dir: placing.dir });
    const next = FLEET.findIndex((f) => !placing.ships.some((s) => s.id === f.id));
    placing.selected = next < 0 ? null : next;
    renderPlacement();
  }

  // ---------- 플레이 ----------
  const me = () => game.players[game.turn];
  const enemyOf = (i) => game.players[1 - i];
  const targetSide = () => enemyOf(game.turn).own;

  function beginPlay(scroll) {
    game.turn = 0;
    weapon = "point";
    root.querySelectorAll("form[data-weapon]").forEach((f) => f.reset());
    $("badge").textContent = badgeText();
    showScreen("play", scroll);
    update();
  }

  function addLog(text, cls = "") {
    game.log.unshift({ text, cls });
  }

  function showError(msg) {
    $("error").hidden = !msg;
    $("error").innerHTML = msg || "";
  }

  function sunkText(sunk) {
    return sunk.map((s) => `<b>${s.name}</b>`).join(", ");
  }

  // 무기 사용. 성공하면 턴을 소비한다.
  function act() {
    if (!game || game.over || game.waiting || game.handoff) return;
    const p = me();
    const side = targetSide();
    const f = form(weapon);
    try {
      let summary = "";
      let overlay = null;
      let rings = [];
      if (weapon === "point" || weapon === "polar") {
        let x;
        let y;
        let label;
        if (weapon === "point") {
          const xs = f.x.value.trim().replace(/[−–]/g, "-");
          const ys = f.y.value.trim().replace(/[−–]/g, "-");
          if (!/^-?\d+$/.test(xs) || !/^-?\d+$/.test(ys)) throw new Error("x, y에 정수 좌표를 입력하세요.");
          x = Number(xs);
          y = Number(ys);
          label = pt([x, y]);
        } else {
          const r = evalConst(f.r.value, "r");
          const t = evalConst(f.t.value, "θ");
          const pp = polarToPoint(r, t);
          if (!pp.exact) throw new Error(`(r cos θ, r sin θ) ≈ (${fmt(pp.x)}, ${fmt(pp.y)})는 격자점이 아니에요. r이나 θ를 다시 계산해 보세요.`);
          x = pp.gx;
          y = pp.gy;
          label = `(r, θ) = (${esc(f.r.value.trim())}, ${esc(f.t.value.trim())}°) → ${pt([x, y])}`;
          overlay = { polar: { x: pp.x, y: pp.y, exact: true } };
        }
        if (!inBoard(board, x, y)) throw new Error(`${pt([x, y])}은 바다 밖이에요. 좌표는 ${num(board.lo)}부터 ${board.hi}까지입니다.`);
        if (side.shots.has(key(x, y))) throw new Error(`${pt([x, y])}은 이미 쏜 점이에요.`);
        const res = fireAt(side, [[x, y]]);
        rings = [[x, y]];
        p.fired += 1;
        p.hits += res.hits;
        summary = `${label} ${res.hits ? '<span class="bs-key-hit">명중!</span>' : "빗나감"}${res.sunk.length ? ` ${sunkText(res.sunk)} 격침!` : ""}`;
        addLog(`${who(p)}${weapon === "polar" ? "🧭" : "🎯"} ${summary}`, res.hits ? "is-hit" : "");
      } else if (weapon === "laser") {
        if (p.charges.laser <= 0) throw new Error("레이저를 모두 썼어요.");
        const rel = parseRelation(f.eq.value, ["="]);
        const pts = laserPoints(rel, board);
        if (!pts.length) throw new Error("이 그래프는 바다의 격자점을 하나도 지나지 않아요.");
        if (!pts.some(([x, y]) => !side.shots.has(key(x, y)))) throw new Error("이미 쏜 점만 지나는 그래프예요.");
        const res = fireAt(side, pts);
        p.charges.laser -= 1;
        p.fired += res.fresh;
        p.hits += res.hits;
        overlay = { curve: curveSegments(rel, board), points: pts, fired: true };
        rings = res.results.filter((r) => r.result !== "repeat").map((r) => [r.x, r.y]);
        summary = `레이저 <code>${esc(rel.text)}</code>: 격자점 ${pts.length}개(새로 ${res.fresh}개) → 명중 <b>${res.hits}</b>${res.sunk.length ? ` · ${sunkText(res.sunk)} 격침!` : ""}`;
        addLog(`${who(p)}⚡ ${summary}`, res.hits ? "is-hit" : "");
      } else {
        if (p.charges.sonar <= 0) throw new Error("탐지기를 모두 썼어요.");
        const rels = sonarRelations(f);
        const pts = regionPoints(rels, board);
        if (!pts.length) throw new Error("이 영역에는 격자점이 하나도 없어요.");
        const count = sonarCount(side, pts);
        p.charges.sonar -= 1;
        overlay = { region: pts, fired: true };
        const text = rels.map((r) => `<code>${esc(r.text)}</code>`).join(" 그리고 ");
        summary = `탐지 ${text}: 격자점 ${pts.length}개 중 숨은 배 칸 <b>${count}개</b>`;
        addLog(`${who(p)}📡 ${summary}`, "is-sonar");
      }
      showError("");
      p.turns += 1;
      p.overlay = overlay;
      p.rings = rings;
      game.lastSummary = summary;
      f.reset();
      if (weapon === "laser" && p.charges.laser <= 0) weapon = "point";
      if (weapon === "sonar" && p.charges.sonar <= 0) weapon = "point";
      afterAction();
    } catch (err) {
      showError(err.message);
      update(false);
    }
  }

  const who = (p) => (settings.mode === "solo" ? "" : `<em>${esc(p.name)}</em> `);

  function evalConst(text, name) {
    if (!text.trim()) throw new Error(`${name} 값을 입력하세요.`);
    const { fn, vars } = parseExpression(text);
    if (vars.length) throw new Error(`${name}에는 x, y 없이 수만 쓰세요.`);
    const v = fn({});
    if (!Number.isFinite(v)) throw new Error(`${name} 값을 계산할 수 없어요.`);
    return v;
  }

  function sonarRelations(f) {
    const texts = [f.q1.value, f.q2.value].map((t) => t.trim()).filter(Boolean);
    if (!texts.length) throw new Error("부등식을 하나 이상 입력하세요. 예: y > x + 2");
    return texts.map((t) => parseRelation(t, ["<", ">", "<=", ">="]));
  }

  function afterAction() {
    const winner = settings.mode === "solo"
      ? (me().turns >= TURN_LIMIT ? 0 : null)
      : matchWinner(game.players.map(p => p.turns), game.players.map(p => p.hits));
    if (winner !== null) {
      game.over = true;
      game.winner = winner;
      update();
      return;
    }
    if (settings.mode === "ai") {
      game.waiting = true;
      update();
      aiTimer = setTimeout(aiTurn, 650);
    } else if (settings.mode === "duel") {
      game.handoff = true;
      update();
    } else update();
  }

  function aiTurn() {
    aiTimer = null;
    if (!game || game.over) return;
    const ai = game.players[1];
    const mine = game.players[0].own;
    const shot = aiShot(mine, settings.level);
    const res = fireAt(mine, [shot]);
    ai.turns += 1;
    ai.fired += 1;
    ai.hits += res.hits;
    game.players[0].incoming = [shot];
    addLog(`<em>컴퓨터</em> 🎯 ${pt(shot)} ${res.hits ? '<span class="bs-key-hit">명중!</span>' : "빗나감"}${res.sunk.length ? ` 내 ${sunkText(res.sunk)} 격침당함!` : ""}`, res.hits ? "is-enemy-hit" : "is-enemy");
    game.aiSummary = `컴퓨터의 반격: ${pt(shot)} ${res.hits ? "명중" : "빗나감"}${res.sunk.length ? ` · 내 ${sunkText(res.sunk)} 격침당함` : ""}`;
    game.waiting = false;
    const winner = matchWinner(game.players.map(p => p.turns), game.players.map(p => p.hits));
    if (winner !== null) {
      game.over = true;
      game.winner = winner;
    }
    update();
  }

  function passTurn() {
    game.handoff = false;
    const prev = me();
    game.turn = 1 - game.turn;
    const next = me();
    weapon = "point";
    openPass(`${next.name}님 차례입니다`, `${prev.name}님은 화면을 보지 마세요! ${next.name}님이 준비되면 누르세요.`, () => {
      showScreen("play");
      update();
    });
  }

  // ---------- 그리기 ----------
  function previewOverlay() {
    if (!practice(root)) return null;
    if (!game || game.over || game.handoff || game.waiting) return null;
    const f = form(weapon);
    try {
      if (weapon === "laser" && f.eq.value.trim()) {
        const rel = parseRelation(f.eq.value, ["="]);
        if (!(practice(root) && settings.preview)) return null;
        return { curve: curveSegments(rel, board), points: laserPoints(rel, board) };
      }
      if (weapon === "sonar" && (f.q1.value.trim() || f.q2.value.trim())) {
        return { region: regionPoints(sonarRelations(f), board) };
      }
      if (weapon === "polar" && f.r.value.trim() && f.t.value.trim()) {
        const pp = polarToPoint(evalConst(f.r.value, "r"), evalConst(f.t.value, "θ"));
        return { polar: { x: pp.x, y: pp.y, exact: pp.exact } };
      }
    } catch { return null; }
    return null;
  }

  function updatePreviewText() {
    if (!game) return;
    const f = form(weapon);
    if (weapon === "laser") {
      const box = $("laser-preview");
      const left = me().charges.laser;
      let text = `남은 레이저 <b>${left}번</b>. 방정식의 그래프가 지나는 격자점을 한 번에 모두 쏩니다.`;
      if (f.eq.value.trim()) {
        try {
          const rel = parseRelation(f.eq.value, ["="]);
          const pts = laserPoints(rel, board);
          text = (practice(root) && settings.preview)
            ? `지나는 격자점 <b>${pts.length}개</b>: ${ptList(pts)}`
            : "미리보기 끔: 그래프가 어느 격자점을 지나는지 스스로 계산해 보세요.";
        } catch (err) { text = `<span class="bs-warn-inline">${esc(err.message)}</span>`; }
      }
      box.innerHTML = text;
    } else if (weapon === "sonar") {
      const box = $("sonar-preview");
      let text = `남은 탐지 <b>${me().charges.sonar}번</b>. 영역 안의 격자점에 숨은 배 칸의 <b>개수</b>를 알려 줍니다.`;
      if (f.q1.value.trim() || f.q2.value.trim()) {
        try {
          const pts = regionPoints(sonarRelations(f), board);
          text = `영역 안의 격자점 <b>${pts.length}개</b>를 탐지합니다.`;
        } catch (err) { text = `<span class="bs-warn-inline">${esc(err.message)}</span>`; }
      }
      box.innerHTML = text;
    } else if (weapon === "polar") {
      const box = $("polar-preview");
      let text = "원점에서 각 θ(x축 양의 방향 기준, 시계 반대 방향) 쪽으로 r만큼 간 점 (r cos θ, r sin θ)을 포격합니다.";
      if (f.r.value.trim() && f.t.value.trim()) {
        try {
          const pp = polarToPoint(evalConst(f.r.value, "r"), evalConst(f.t.value, "θ"));
          text = pp.exact
            ? `착탄 지점 (${fmt(pp.x)}, ${fmt(pp.y)}) → 격자점 <b>${pt([pp.gx, pp.gy])}</b>${inBoard(board, pp.gx, pp.gy) ? "" : " <span class=\"bs-warn-inline\">바다 밖</span>"}`
            : `착탄 지점 ≈ (${fmt(pp.x)}, ${fmt(pp.y)}) <span class="bs-warn-inline">격자점이 아니에요</span>`;
        } catch (err) { text = `<span class="bs-warn-inline">${esc(err.message)}</span>`; }
      }
      box.innerHTML = text;
    } else {
      $("point-help").textContent = settings.click
        ? "보드의 격자점을 눌러 바로 쏘거나, x와 y를 입력하고 Enter를 누르세요."
        : "좌표 입력 모드: x와 y를 입력하고 Enter를 누르세요(보드 클릭 불가).";
    }
  }

  function renderTarget() {
    const p = me();
    const side = targetSide();
    const preview = previewOverlay();
    const overlay = preview || p.overlay;
    const interactive = settings.click && weapon === "point" && !game.over && !game.waiting && !game.handoff;
    $("target-board").innerHTML = boardSvg(board, {
      ships: side.ships,
      shots: side.shots,
      showShips: game.over ? "reveal" : "sunk",
      interactive,
      overlay,
      rings: preview ? [] : p.rings,
      label: "적의 바다"
    });
    $("target-title").textContent = settings.mode === "duel" ? `${enemyOf(game.turn).name}님의 바다` : "적의 바다";
  }

  function fleetHtml(side) {
    return side.ships.map((s) => {
      const sunk = isSunk(side, s);
      return `<div class="bs-fleet-row ${sunk ? "is-sunk" : ""}"><span class="bs-cells">${"<i></i>".repeat(s.len)}</span><span>${s.name}</span><small>${sunk ? "격침" : `${s.len}칸`}</small></div>`;
    }).join("");
  }

  function renderSide() {
    const side = targetSide();
    $("fleet").innerHTML = fleetHtml(side);
    const own = me().own;
    $("own-wrap").hidden = !own;
    if (own) {
      $("own-title").textContent = settings.mode === "duel" ? `${me().name}님의 바다` : "내 바다";
      $("own-board").innerHTML = boardSvg(board, { ships: own.ships, shots: own.shots, showShips: "all", small: true, rings: me().incoming, label: "내 바다" });
      $("own-fleet").innerHTML = fleetHtml(own);
    }
    $("log").innerHTML = game.log.slice(0, 40).map((l) => `<li class="${l.cls}">${l.text}</li>`).join("") || '<li class="bs-muted">아직 기록이 없습니다.</li>';
  }

  function renderStats() {
    const p = me();
    const side = targetSide();
    const left = shipCellTotal(side) - hitCount(side);
    const items = [
      ["작전 횟수", `${p.turns} / ${TURN_LIMIT}`],
      ["명중 / 쏜 점", `${p.hits} / ${p.fired}`],
      ["명중률", p.fired ? `${Math.round((p.hits / p.fired) * 100)}%` : "–"],
      [settings.mode === "solo" ? "남은 적 배 칸" : "상대 명중", settings.mode === "solo" ? `${left}` : `${enemyOf(game.turn).hits}칸`],
      ["레이저 · 탐지", `${p.charges.laser} · ${p.charges.sonar}`]
    ];
    $("stats").innerHTML = items.map(([label, value]) => `<div class="bs-stat"><span>${label}</span><strong>${value}</strong></div>`).join("");
  }

  function renderTabs() {
    const p = me();
    const avail = { point: true, polar: true, laser: settings.laser > 0, sonar: settings.sonar > 0 };
    $("tabs").innerHTML = WEAPONS.filter((w) => avail[w.id]).map((w) => {
      const left = w.id === "laser" ? p.charges.laser : w.id === "sonar" ? p.charges.sonar : null;
      return `<button type="button" role="tab" class="bs-tab ${weapon === w.id ? "is-active" : ""}" data-tab="${w.id}" aria-selected="${weapon === w.id}" ${left === 0 ? "disabled" : ""}>${w.icon} ${w.label}${left === null ? "" : ` <small>${left}</small>`}</button>`;
    }).join("");
    root.querySelectorAll("form[data-weapon]").forEach((f) => { f.hidden = f.dataset.weapon !== weapon; });
  }

  function statusText() {
    const p = me();
    if (game.over) {
      return settings.mode === "solo" ? `10번의 작전 완료 · 명중 ${p.hits}칸` : `양측 10번의 작전 완료 · ${game.winner === -1 ? "무승부" : `${esc(game.players[game.winner].name)}님 승리!`}`;
    }
    if (game.waiting) return `${game.lastSummary} · 컴퓨터가 조준 중…`;
    if (game.handoff) return game.lastSummary;
    const parts = [];
    if (settings.mode === "duel") parts.push(`<b>${esc(p.name)}</b>님 차례`);
    if (settings.mode === "ai" && game.aiSummary) parts.push(game.aiSummary);
    else if (game.lastSummary && settings.mode !== "duel") parts.push(game.lastSummary);
    if (!p.turns && !parts.length) parts.push("무기를 고르고 첫 포격을 시작하세요.");
    return parts.join(" · ");
  }

  function renderFinal() {
    if (game.over) report(root, game.winner === -1 ? 'draw' : game.winner === 0 ? 'win' : 'loss', game.players[0].hits);
    $("final").hidden = !game.over;
    $("handoff").hidden = !game.handoff || game.over;
    $("controls").hidden = game.over || game.handoff;
    if (game.handoff) $("handoff-text").innerHTML = `${game.lastSummary}<br><small class="bs-muted">결과를 확인했다면 화면을 ${esc(enemyOf(game.turn).name)}님에게 넘기세요.</small>`;
    if (!game.over) return;
    const p = game.players[0];
    if (settings.mode === "solo") {
      $("final-title").textContent = `작전 완료! 명중 ${p.hits}칸`;
      const rate = p.fired ? Math.round(p.hits / p.fired * 100) : 0;
      $("final-text").textContent = `10번의 작전 · 명중 ${p.hits} / 17칸 · 명중률 ${rate}%`;
      $("next").textContent = "새 함대로 다시 →";
    } else {
      $("final-title").textContent = game.winner === -1 ? "무승부!" : `${game.players[game.winner].name}님 승리! 🎉`;
      $("final-text").textContent = `각자 10번의 작전 · ${game.players.map(p => `${p.name} 명중 ${p.hits}칸`).join(" · ")}`;
      $("next").textContent = settings.mode === "ai" ? "함대 다시 배치 →" : "다시 대결 →";
    }
  }

  function update(clearError = true) {
    if (!game) return;
    if (clearError && game.over) showError("");
    renderStats();
    renderTabs();
    renderTarget();
    updatePreviewText();
    $("status").innerHTML = statusText();
    root.querySelectorAll("form[data-weapon] button[type=submit]").forEach((b) => { b.disabled = game.waiting || game.over || game.handoff; });
    renderFinal();
    renderSide();
  }

  // ---------- 이벤트 ----------
  root.querySelectorAll('input[name="bs-mode"], [data-bs="board"]').forEach((el) => el.addEventListener("change", updateSetup));
  $("start").addEventListener("click", startMatch);
  $("pass-ok").addEventListener("click", () => { const fn = passNext; passNext = null; fn?.(); });

  $("ship-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick]");
    if (!b) return;
    const i = Number(b.dataset.pick);
    const spec = FLEET[i];
    placing.ships = placing.ships.filter((s) => s.id !== spec.id);
    placing.selected = i;
    renderPlacement();
  });
  $("place-board").addEventListener("click", (e) => {
    const c = e.target.closest("[data-x]");
    if (c) placeAt(Number(c.dataset.x), Number(c.dataset.y));
  });
  $("place-board").addEventListener("mouseover", (e) => {
    const c = e.target.closest("[data-x]");
    const h = c ? [Number(c.dataset.x), Number(c.dataset.y)] : null;
    if (String(h) === String(placing?.hover)) return;
    placing.hover = h;
    renderPlacement();
  });
  $("place-board").addEventListener("mouseleave", () => { if (placing) { placing.hover = null; renderPlacement(); } });
  const rotate = () => { placing.dir = placing.dir === "h" ? "v" : "h"; renderPlacement(); };
  $("place-dir").addEventListener("click", rotate);
  $("place-random").addEventListener("click", () => {
    placing.ships = randomFleet(board);
    placing.selected = null;
    renderPlacement();
  });
  $("place-clear").addEventListener("click", () => {
    placing.ships = [];
    placing.selected = 0;
    renderPlacement();
  });
  $("place-ok").addEventListener("click", () => {
    if (placing.ships.length < FLEET.length) return;
    game.players[placing.index].own = createSide(board, placing.ships);
    const done = placing.done;
    placing = null;
    done();
  });

  $("tabs").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (!b || b.disabled) return;
    weapon = b.dataset.tab;
    showError("");
    update();
    form(weapon).querySelector("input")?.focus();
  });
  root.querySelectorAll("form[data-weapon]").forEach((f) => {
    f.addEventListener("submit", (e) => { e.preventDefault(); act(); });
    f.addEventListener("input", () => { renderTarget(); updatePreviewText(); });
  });
  root.querySelectorAll("[data-chips]").forEach((box) => box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fill]");
    if (!b) return;
    const f = form(box.dataset.chips);
    const input = box.dataset.chips === "sonar" && f.q1.value.trim() && !f.q2.value.trim() ? f.q2 : (f.eq || f.q1);
    input.value = b.dataset.fill;
    renderTarget();
    updatePreviewText();
    input.focus();
  }));
  $("target-board").addEventListener("click", (e) => {
    const c = e.target.closest("[data-x]");
    if (!c || weapon !== "point" || !settings.click) return;
    const f = form("point");
    f.x.value = c.dataset.x;
    f.y.value = c.dataset.y;
    act();
  });
  $("target-board").addEventListener("mousemove", (e) => {
    const c = e.target.closest("[data-x]");
    $("readout").textContent = c ? `조준 ${pt([Number(c.dataset.x), Number(c.dataset.y)])}` : "";
  });
  $("target-board").addEventListener("mouseleave", () => { $("readout").textContent = ""; });
  $("handoff-ok").addEventListener("click", passTurn);
  $("next").addEventListener("click", () => {
    clearTimeout(aiTimer);
    startMatch();
  });
  $("restart").addEventListener("click", () => showScreen("setup"));
  root.querySelector(".game-nav").addEventListener("click", (event) => {
    const button = event.target.closest("[data-nav]");
    if (!button) return;
    clearTimeout(aiTimer);
    if (button.dataset.nav === "setup") showScreen("setup");
    else if (button.dataset.nav === "playground") backToCatalog?.();
    else goHome?.();
  });

  function onKey(event) {
    if (!root.isConnected || screen !== "place" || !placing) return;
    if (event.target.closest?.("input, select, textarea")) return;
    if ((event.key === "r" || event.key === "R") && !event.ctrlKey && !event.metaKey) {
      rotate();
      event.preventDefault();
    }
  }
  document.addEventListener("keydown", onKey);

  updateSetup();
  showScreen("setup", false);

  return () => {
    clearTimeout(aiTimer);
    document.removeEventListener("keydown", onKey);
  };
}
