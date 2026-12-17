import { practice, report } from "../../runtime.js";
import { CATALOG, createGame, transition, isFinished } from './engine.js';
import { EXITS, FIXED_WALLS, SLOTS, TICK_MS, canEscape } from './board.js';

export const meta = {
  category: 'record',
  id: "money-bug",
  subject: "common1",
  type: "games",
  title: "돈벌레의 행선지",
  summary: "일차방정식을 풀어 칸막이를 세우고, 돈벌레가 도착할 출구를 예측해 코인을 불리는 전략 게임입니다.",
  mark: "₩",
  hash: "#money-bug",
  stylesheet: "./games/items/money-bug/style.css",
  standalone: "./games/items/money-bug/standalone.html"
};

export function render() {
  return `
    <section class="money-bug playground-content-page is-active" aria-labelledby="moneyBugTitle">
  <header class="mb-header"><div><p class="eyebrow">Common Math Game</p><strong class="brand">MATHVERSE <span>MATH PLAY</span></strong></div><div class="mb-header-actions"><nav class="game-nav" aria-label="게임 화면 이동"><button class="secondary small-button" data-nav="setup" type="button">게임 시작페이지</button><button class="secondary small-button" data-nav="playground" type="button">매스버스 놀이터</button><button class="secondary small-button" data-nav="home" type="button">홈</button></nav><span class="badge">개인 보드 · 6개 출구</span></div></header>
  <div data-screen="setup">
  <section class="intro"><p class="eyebrow">풀고, 설계하고, 예측하세요</p><h1 id="moneyBugTitle">돈벌레<span>의 행선지는?</span></h1><p>문제를 풀어 칸막이를 세우고, 선택한 출구로 돈벌레를 유도하세요.</p></section>
  <section data-mb="setup" class="panel setup">
    <h2>새 게임 준비</h2><p>10코인으로 시작해요. 칸막이와 힌트에 사용할 코인도 남겨 두세요.</p>
    <div class="fields"><label>진행 방식<select data-mb="mode"><option value="multi">코인 도전 · 5라운드</option><option value="single">단판 · 목표 출구 도전</option></select></label><label>학년<select data-mb="grade"></select></label><label>과목<select data-mb="subject"></select></label><label>단원<select data-mb="unit"></select></label></div>
    <p class="muted">현재 예시 범위는 중학교 1학년 수학 · 일차방정식입니다. 각 항목의 ‘전체 랜덤’을 선택하면 등록된 범위에서 무작위로 출제됩니다.</p>
    <button data-mb="new-game" class="primary">게임 시작 <span>→</span></button>
  </section>
  </div>
  <section data-mb="play" data-screen="play" hidden>
    <div class="stats"><div><small>ROUND</small><strong data-mb="round-label"></strong></div><div><small>보유 코인</small><strong data-mb="coins"></strong></div><div><small>설치한 칸막이</small><strong data-mb="walls"></strong></div><div><small>사용한 힌트 · 게임 전체</small><strong data-mb="hints"></strong></div></div>
    <div class="game-layout">
      <section class="panel board-panel"><div class="board-title"><h2>나의 보드</h2><span data-mb="phase" class="badge"></span></div><p data-mb="board-help" class="muted"></p><div data-mb="board" class="board" aria-label="좌우에 출구가 3개씩 있는 돈벌레 보드"></div><div class="legend"><span>● 돈벌레</span><span>━ 고정 장애물 / 칸막이</span><span>· · 이동 경로</span></div><p data-mb="timer" class="muted"></p></section>
      <aside class="panel controls">
        <section data-mb="bet-panel"><p class="eyebrow">01 · 예측</p><h2>어디로 나올까요?</h2><p>출구 하나와 베팅 금액을 선택하세요.</p><div data-mb="exit-options" class="exit-options"></div><form data-mb="bet-form"><label>베팅 코인<input data-mb="bet-amount" type="number" min="1" step="1" value="1" required></label><p class="muted">적중하면 원금 포함 3배 지급. 확정 후에는 변경할 수 없어요.</p><button class="primary">베팅 확정 →</button></form></section>
        <section data-mb="build-panel" hidden><p class="eyebrow">02 · 설계</p><h2>문제로 길을 바꿔요</h2><p>보드의 점선 칸막이를 선택하세요. 정답을 맞히면 1코인을 사용해 설치됩니다.</p><div data-mb="question-empty" class="empty">칸막이 위치를 선택하면<br>이곳에 문제가 나타나요.</div><form data-mb="answer-form" hidden><p data-mb="question-meta" class="muted"></p><h3 data-mb="question"></h3><label>x의 값<input data-mb="answer" type="text" inputmode="text" autocomplete="off" placeholder="음수는 - 부호와 함께 입력" required></label><button data-mb="submit-answer" class="primary">정답 확인 · 설치 1코인</button><button type="button" data-mb="hint-button" class="secondary">힌트 보기 · 1코인</button><p data-mb="hint-text" class="hint" hidden></p></form><button data-mb="run" class="run">돈벌레 출발 →</button></section>
        <section data-mb="running-panel" hidden><p class="eyebrow">03 · 관찰</p><h2>돈벌레가 움직여요</h2><p>앞으로 가다가 방향을 바꾸고, 벽을 만나면 돌아갑니다.</p><p data-mb="running-target" class="target"></p><p class="muted">최대 30초 이동합니다. 시간 초과 시 베팅액만 반환됩니다.</p></section>
        <section data-mb="result-panel" hidden><p class="eyebrow">04 · 결과</p><h2 data-mb="result-title"></h2><p data-mb="result-description"></p><div data-mb="final-balance" class="target"></div><button data-mb="next" class="primary">다음 라운드 →</button><button data-mb="restart" class="secondary">새 게임 준비</button></section>
        <p data-mb="message" role="status" aria-live="polite"></p>
      </aside>
    </div>
    <section class="panel history"><h2>라운드 기록</h2><div class="table-scroll"><table><thead><tr><th>라운드</th><th>예측 / 도착</th><th>베팅</th><th>지급</th><th>정답 / 시도</th><th>잔액</th></tr></thead><tbody data-mb="history"></tbody></table></div><p class="muted">기록은 현재 페이지에서 유지됩니다. 새로고침하거나 새 게임을 시작하면 초기화됩니다.</p></section>
  </section>
  <details class="rules"><summary>게임 규칙</summary><ul><li>게임용 가상 코인 10개로 시작합니다. 5라운드 종료 또는 정산 후 0코인이 되면 게임이 끝납니다.</li><li>칸막이는 라운드당 최대 4개입니다. 모든 출구로 가는 길을 막는 설치는 금지됩니다.</li><li>오답은 비용 없이 재도전할 수 있습니다. 힌트는 1코인이며 게임 전체에서 최대 3회 사용합니다.</li><li>베팅액과 설치·힌트 비용은 각각 차감됩니다. 베팅으로 잔액이 0이 되어도 해당 라운드는 진행됩니다.</li><li>매 라운드 칸막이와 문제가 초기화됩니다. 코인과 힌트 사용 횟수는 이어집니다.</li><li>단판은 선택한 출구 도착 여부로 성공을 판단합니다. 코인 도전은 최종 자금을 기록합니다.</li></ul></details>
</section>
  `;
}

export function mount(root, { backToCatalog, goHome } = {}) {

  // 준비 화면과 게임 화면을 서로 다른 화면처럼 전환한다.
  function showScreen(name, scroll = true) {
    root.querySelectorAll('[data-screen]').forEach(el => { el.hidden = el.dataset.screen !== name; });
    root.querySelector('[data-nav="setup"]').hidden = name === 'setup';
    if (scroll) root.scrollIntoView({ block: 'start' });
  }

  const $ = name => root.querySelector(`[data-mb="${name}"]`);
  let game = null, selected = null, target = 0, timer = null;
  const phases = { bet: '01 예측', build: '02 설계', running: '03 관찰', result: '04 결과' };

  function populateFilters() {
    let pool = CATALOG;
    for (const key of ['grade', 'subject', 'unit']) {
      const previous = $(key).value;
      $(key).replaceChildren(new Option('전체 랜덤', ''));
      for (const value of new Set(pool.map(item => item[key]))) $(key).add(new Option(value, value));
      if ([...$(key).options].some(option => option.value === previous)) $(key).value = previous;
      if ($(key).value) pool = pool.filter(item => item[key] === $(key).value);
    }
  }
  populateFilters();
  for (const key of ['grade', 'subject', 'unit']) $(key).addEventListener('change', populateFilters);

  function dispatch(action) { game = transition(game, action); render(); }
  function message(text) { $('message').textContent = text; }

  function place(element, rect) {
    element.style.left = `${rect.x}%`;
    element.style.top = `${rect.y}%`;
    element.style.width = `${rect.w}%`;
    element.style.height = `${rect.h}%`;
  }

  function renderMotion() {
    const round = game.round;
    const bug = $('board').querySelector('.bug');
    bug.style.left = `${round.position.x}%`;
    bug.style.top = `${round.position.y}%`;
    bug.style.transform = `translate(-50%, -50%) rotate(${round.angle}rad)`;
    $('board').querySelector('.trail-line').setAttribute('points', round.path.map(point => `${point.x},${point.y}`).join(' '));
    $('board').dataset.phase = round.phase;
  }

  function renderBoard() {
    const r = game.round;
    if ($('board').dataset.phase === 'running') {
      renderMotion();
      return;
    }
    const fragment = document.createDocumentFragment();
    for (const [index, exit] of EXITS.entries()) {
      const pocket = document.createElement('div');
      const chosen = index === (r.phase === 'bet' ? target : r.target);
      pocket.className = `exit-pocket ${exit.side}${chosen ? ' chosen' : ''}`;
      place(pocket, { x: exit.side === 'left' ? 1 : 82, y: exit.top, w: 17, h: exit.bottom - exit.top });
      const label = document.createElement('strong');
      label.textContent = String(index + 1).padStart(2, '0');
      const reward = document.createElement('small');
      reward.textContent = '× 3';
      pocket.append(label, reward);
      fragment.append(pocket);
    }
    const arena = document.createElement('div');
    arena.className = 'arena';
    fragment.append(arena);
    const trail = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    trail.setAttribute('viewBox', '0 0 100 100');
    trail.setAttribute('preserveAspectRatio', 'none');
    trail.classList.add('trail');
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    line.classList.add('trail-line');
    trail.append(line);
    fragment.append(trail);
    for (const wall of FIXED_WALLS) {
      const obstacle = document.createElement('div');
      obstacle.className = 'barrier fixed';
      place(obstacle, wall);
      fragment.append(obstacle);
    }
    for (const [index, slot] of SLOTS.entries()) {
      const button = document.createElement('button');
      const installed = r.walls.includes(slot.key);
      const blocked = !canEscape([...r.walls, slot.key]);
      button.className = `slot${installed ? ' installed' : ''}${selected === slot.key ? ' selected' : ''}`;
      place(button, { x: slot.x - 1.2, y: slot.y - 1.2, w: slot.w + 2.4, h: slot.h + 2.4 });
      const rail = document.createElement('span');
      rail.className = 'slot-rail';
      rail.style.left = `${1.2 / (slot.w + 2.4) * 100}%`;
      rail.style.right = rail.style.left;
      rail.style.top = `${1.2 / (slot.h + 2.4) * 100}%`;
      rail.style.bottom = rail.style.top;
      button.append(rail);
      button.disabled = r.phase !== 'build' || installed || blocked || r.walls.length >= 4 || game.coins < 1;
      button.title = blocked ? '모든 출구로 가는 길을 막을 수 없어요' : installed ? '설치 완료' : '문제를 풀어 칸막이 설치';
      button.setAttribute('aria-label', `${index + 1}번 위치 칸막이 · ${button.title}`);
      button.addEventListener('click', () => {
        selected = slot.key;
        $('answer').value = '';
        message('');
        render();
        $('answer').focus();
      });
      fragment.append(button);
    }
    const start = document.createElement('div');
    start.className = 'start-mark';
    start.textContent = 'START';
    fragment.append(start);
    const bug = document.createElement('div');
    bug.className = 'bug';
    bug.setAttribute('role', 'img');
    bug.setAttribute('aria-label', '돈벌레');
    for (const name of ['legs', 'body', 'head', 'antennae']) {
      const part = document.createElement('span');
      part.className = `bug-${name}`;
      bug.append(part);
    }
    fragment.append(bug);
    $('board').replaceChildren(fragment);
    renderMotion();
  }

  function render() {
    if (game && isFinished(game)) report(root, game.mode === 'single' ? (game.round.result?.exit === game.round.result?.target ? 'win' : 'loss') : game.coins >= 10 ? 'win' : 'loss', game.coins);
    const r = game.round;
    $('round-label').textContent = `${game.number} / ${game.mode === 'single' ? 1 : 5}`;
    $('coins').textContent = `${game.coins} C`;
    $('walls').textContent = `${r.walls.length} / 4`;
    $('hints').textContent = `${game.hintsUsed} / 3`;
    $('phase').textContent = phases[r.phase];
    $('board-help').textContent = r.phase === 'build' ? '금색 점선에 칸막이를 설치하세요. 짙은 막대는 고정 장애물입니다.' : '좌우 6개 출구 중 금색 테두리가 예측한 출구입니다.';
    for (const phase of ['bet', 'build', 'running', 'result']) $(`${phase}-panel`).hidden = phase !== r.phase;
    $('bet-amount').max = String(game.coins);
    $('timer').textContent = r.phase === 'running' || r.phase === 'result' ? `이동 시간 ${(r.steps * TICK_MS / 1000).toFixed(1)} / 30초` : '중앙에서 출발 · 왼쪽 1–3번 / 오른쪽 4–6번 출구';
    $('running-target').textContent = `${r.target + 1}번 출구 · ${r.bet}코인`;
    if (r.phase === 'bet') {
      $('exit-options').replaceChildren(...EXITS.map((_, index) => {
        const button = document.createElement('button'); button.textContent = `${index + 1}번`;
        button.className = index === target ? 'active' : '';
        button.setAttribute('aria-pressed', String(index === target));
        button.onclick = () => { target = index; render(); }; return button;
      }));
    }
    $('question-empty').hidden = !!selected;
    $('answer-form').hidden = !selected;
    if (selected) {
      const question = r.questions[selected];
      $('question').textContent = question.prompt;
      $('question-meta').textContent = `${question.grade} · ${question.subject} · ${question.unit}`;
      const revealed = r.hints.includes(selected);
      $('hint-text').hidden = !revealed; $('hint-text').textContent = revealed ? question.hint : '';
      $('hint-button').disabled = revealed || game.hintsUsed >= 3 || game.coins < 1;
      $('hint-button').textContent = revealed ? '힌트 사용 완료' : `힌트 보기 · 1코인 (${3 - game.hintsUsed}회 남음)`;
      $('submit-answer').disabled = game.coins < 1 || r.walls.length >= 4;
    }
    if (r.phase === 'result') {
      const result = r.result, finished = isFinished(game);
      $('result-title').textContent = result.exit < 0 ? '시간이 다 되었어요' : result.exit === result.target ? '예측 성공!' : '다른 출구에 도착했어요';
      $('result-description').textContent = `${result.exit < 0 ? '베팅액 반환' : `${result.exit + 1}번 출구 도착`} · ${result.payout}코인 지급 · 정답 ${result.correct}개 / 제출 ${result.attempts}회`;
      $('final-balance').textContent = `${finished ? '최종 자금' : '현재 자금'} ${game.coins}코인 (${game.coins - 10 >= 0 ? '+' : ''}${game.coins - 10})`;
      $('next').hidden = finished;
    }
    $('history').replaceChildren(...game.history.map(result => {
      const row = document.createElement('tr');
      for (const value of [result.number, `${result.target + 1} / ${result.exit < 0 ? '시간 초과' : result.exit + 1}`, result.bet, result.payout, `${result.correct} / ${result.attempts}`, result.coins]) {
        const cell = document.createElement('td'); cell.textContent = String(value); row.append(cell);
      }
      return row;
    }));
    renderBoard();
  }

  $('new-game').onclick = () => {
    clearInterval(timer);
    const filters = Object.fromEntries(['grade', 'subject', 'unit'].map(key => [key, $(key).value]));
    game = createGame($('mode').value, filters); selected = null; target = 0;
    showScreen('play'); $('bet-amount').value = '1'; message(''); render();
  };
  $('bet-form').onsubmit = event => { event.preventDefault(); dispatch({ type: 'bet', amount: Number($('bet-amount').value), target }); message('칸막이를 설치하거나 바로 출발할 수 있어요.'); };
  $('answer-form').onsubmit = event => {
    event.preventDefault();
    if (!selected || game.round.phase !== 'build') return;
    const key = selected;
    dispatch({ type: 'answer', key, answer: $('answer').value });
    if (game.round.walls.includes(key)) { selected = null; render(); message('정답! 1코인을 사용해 칸막이를 설치했어요.'); }
    else { message(game.coins < 1 ? '설치할 코인이 부족해요. 돈벌레를 출발시켜 주세요.' : '정답이 아니에요. 다시 풀어보세요.'); $('answer').select(); }
  };
  $('hint-button').onclick = () => { dispatch({ type: 'hint', key: selected }); message(game.coins === 0 ? '남은 코인이 없어 설치할 수 없어요. 돈벌레를 출발시켜 주세요.' : '힌트에 1코인을 사용했어요.'); };
  $('run').onclick = () => {
    if (game.round.phase !== 'build') return;
    selected = null; message(''); dispatch({ type: 'start' });
    timer = setInterval(() => { dispatch({ type: 'tick' }); if (game.round.phase === 'result') clearInterval(timer); }, TICK_MS);
  };
  $('next').onclick = () => { selected = null; target = 0; $('bet-amount').value = '1'; message(''); dispatch({ type: 'next' }); };
  $('restart').onclick = () => { clearInterval(timer); showScreen('setup'); $('new-game').focus(); };
  const stopTimer = () => clearInterval(timer);
  window.addEventListener('pagehide', stopTimer);
  root.querySelector('.game-nav').addEventListener('click', event => {
    const button = event.target.closest('[data-nav]');
    if (!button) return;
    stopTimer();
    if (button.dataset.nav === 'setup') showScreen('setup');
    else if (button.dataset.nav === 'playground') backToCatalog?.();
    else goHome?.();
  });
  showScreen('setup', false);

  return () => {
    stopTimer();
    window.removeEventListener('pagehide', stopTimer);
  };
}
