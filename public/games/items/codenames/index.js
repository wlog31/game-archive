import {report} from '../../runtime.js';
import {createGame, giveClue, guess, endTurn, remaining, LABELS} from './engine.js';

export const meta = {
  id: 'codenames', title: '코드네임', category: 'arcade', type: 'games', mark: '▤',
  summary: '한 단어의 힌트로 우리 팀 비밀 요원을 찾아라! 암살자를 피해 25장의 단어를 추리하는 두 팀의 연상 게임. 한 기기에서 4명 이상 함께 즐깁니다.'
};
const esc = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const countLabel = count => count === 0 ? '0 · 무제한' : count;

export function render() {
  return `<section class="codenames playground-content-page">
    <div data-screen="setup"><section class="cn-setup">
      <h2>작전 준비</h2><div class="cn-fields">
        <label>선공 팀<select data-cn="first"><option value="random">무작위</option><option value="red">레드 팀</option><option value="blue">블루 팀</option></select></label>
      </div><p>레드·블루 팀으로 나누고, 각 팀에서 팀장 한 명을 정하세요. 팀장만 정답표를 확인하고 나머지 팀원은 단어를 추측합니다. 팀마다 2명 이상을 권장합니다.</p>
      <p>팀장에게 기기를 건네기 전에 팀원은 화면을 보지 마세요. 힌트 전달 뒤에는 정답표가 가려집니다.</p>
      <button class="primary" data-start type="button">게임 시작</button>
    </section></div>
    <section data-screen="play" hidden><div data-cn="table"></div></section>
    <details class="cn-rules"><summary>코드네임 게임 규칙</summary>
      <ul><li>한 기기에서 두 팀이 플레이합니다. 각 팀에 팀장 1명과 추리하는 팀원 1명 이상을 정하세요.</li>
      <li>5×5 단어 카드에 선공 팀 요원 9명, 후공 팀 요원 8명, 시민 7명, 암살자 1명이 숨어 있습니다. 팀장만 정답표를 봅니다.</li>
      <li>팀장은 단어의 뜻을 연결하는 <b>한 단어와 숫자</b>를 힌트로 줍니다. 예: 천체 2. 보드의 미공개 단어나 그 일부는 힌트로 쓸 수 없습니다. 발음·철자·위치로 알려 주지 마세요. 의미와 관련된 힌트인지는 함께 판단하세요.</li>
      <li>팀원은 한 장 이상 추측합니다. 우리 요원을 맞히면 계속하거나 차례를 끝낼 수 있고, 최대 <b>힌트 숫자 + 1장</b>까지 고릅니다. 예전 힌트의 단어도 고를 수 있습니다. 숫자 0은 추측 횟수 제한이 없습니다.</li>
      <li>시민이나 상대 요원을 고르면 즉시 상대 차례입니다. <b>암살자를 고르면 즉시 패배</b>합니다. 상대의 마지막 요원을 골라 줘도 상대가 승리합니다.</li>
      <li>우리 팀 요원을 모두 찾으면 승리합니다. 팀 대전 결과는 개인 전적과 순위에 반영되지 않습니다.</li></ul>
      <p>규칙 참고: <a href="https://www.czechgames.com/games/codenames" target="_blank" rel="noopener noreferrer">Czech Games Edition · Codenames</a>. 한국어 단어 목록과 화면은 자체 구성입니다.</p>
    </details>
  </section>`;
}

export function mount(root) {
  const $ = key => root.querySelector(`[data-cn="${key}"]`);
  let game = null, keyVisible = false, selected = null, handoff = true, error = '', lastResult = '', disposed = false;
  function draw(focus = '') {
    if (disposed || !game) return;
    const over = game.phase === 'over', team = LABELS[game.turn];
    $('table').innerHTML = `<div class="cn-score" aria-label="남은 비밀 요원">
      ${['red','blue'].map(color => `<div class="cn-team cn-${color} ${!over && game.turn === color ? 'is-turn' : ''}"><span>${LABELS[color]} ${game.first === color ? '· 선공' : ''}</span><strong>${remaining(game, color)}<small>명 남음</small></strong></div>`).join('')}
      <div class="cn-mission"><span>SECRET WORDS</span><b>${over ? '작전 종료' : `${game.round}번째 차례`}</b></div></div>
      <p class="cn-status" role="status" aria-live="polite">${over ? `${LABELS[game.winner]} 승리! ${game.reason === 'assassin' ? '상대 팀이 암살자를 선택했습니다.' : '모든 비밀 요원을 찾았습니다.'}` : handoff ? `${lastResult ? esc(lastResult) + ' ' : ''}${team} 팀장에게 기기를 건네세요.` : game.phase === 'clue' ? `${team} 팀장 · 팀원이 화면을 보지 않는지 확인하고 힌트를 정하세요.` : `${lastResult ? esc(lastResult) + ' ' : ''}${team} 팀원 · 단어를 선택하세요.`}</p>
      ${handoff && !over ? `<div class="cn-handoff"><span aria-hidden="true">◈</span><h2>${team} 팀장 차례</h2><p>팀원은 화면을 보지 마세요.<br>팀장만 아래 버튼을 눌러 정답표를 확인하세요.</p><button class="primary" data-action="key">팀장입니다 · 정답표 열기</button></div>` : `
      ${!over && game.phase === 'clue' ? `<div class="cn-key-note"><b>팀장 전용 ${keyVisible ? '정답표' : '화면'}</b><span>● 레드 팀　◆ 블루 팀　○ 시민　✕ 암살자</span><button class="secondary" data-action="toggle-key" aria-pressed="${keyVisible}">${keyVisible ? '정답표 가리기' : '정답표 다시 보기'}</button></div>` : ''}
      <div class="cn-board" role="group" aria-label="단어 카드 25장">${game.cards.map((card, i) => {
        const visible = over || keyVisible || card.revealed;
        const enabled = !over && game.phase === 'guess' && !card.revealed;
        return `<button type="button" class="cn-card ${visible ? `cn-${card.role}` : ''} ${card.revealed ? 'is-revealed' : ''} ${selected === i ? 'is-selected' : ''}" data-card="${i}" ${enabled ? '' : 'disabled'} aria-pressed="${selected === i}" aria-label="${esc(card.word)}${visible ? ' · ' + LABELS[card.role] + (card.revealed ? ' · 공개됨' : '') : ''}"><span class="cn-card-id">${String(i+1).padStart(2,'0')}</span><b>${esc(card.word)}</b><span class="cn-role">${visible ? `${{red:'●',blue:'◆',neutral:'○',assassin:'✕'}[card.role]} ${LABELS[card.role]}${card.revealed ? ' · 공개' : ''}` : '미확인 요원'}</span></button>`;
      }).join('')}</div>
      ${over ? `<div class="cn-result"><h2>${LABELS[game.winner]} 작전 성공</h2><p>전체 정답표가 공개되었습니다. 다시 준비해서 새로운 단어로 도전하세요.</p><button class="primary" data-return>다시 준비하기</button></div>` : game.phase === 'clue' ? `
      <form class="cn-clue-form" data-cn="clue-form"><label>한 단어 힌트<input name="word" maxlength="20" required autocomplete="off" placeholder="예: 천체" aria-describedby="cn-hint-help"></label><label>연결된 단어 수<select name="count">${[1,2,3,4,5,6,7,8,9,0].map(n => `<option value="${n}">${countLabel(n)}</option>`).join('')}</select></label><button class="primary" type="submit">정답표 가리고 힌트 전달</button><p id="cn-hint-help">힌트를 전달하면 정답표가 가려집니다. 그다음 기기를 팀원에게 건네세요.</p><p class="cn-error" role="alert">${esc(error)}</p></form>` : `
      <div class="cn-guess-controls"><div class="cn-clue"><span>이번 힌트</span><strong>${esc(game.clue.word)} <em>${countLabel(game.clue.count)}</em></strong><small>${game.clue.count === 0 ? '횟수 제한 없이 추측' : `최대 ${game.left}장 더 추측 가능`} · ${game.guesses}장 선택함</small></div>
        <div class="cn-actions"><button class="primary" data-action="guess" ${selected === null ? 'disabled' : ''}>${selected === null ? '카드를 골라 주세요' : `‘${esc(game.cards[selected].word)}’ 선택 확정`}</button><button class="secondary" data-action="pass" ${game.guesses === 0 ? 'disabled' : ''}>차례 마치기</button></div><p class="cn-error" role="alert">${esc(error)}</p></div>`}`}
      <details class="cn-history"><summary>작전 기록 (${game.history.length})</summary><ol>${game.history.map(event => `<li><b>${LABELS[event.team]}</b> ${event.type === 'clue' ? `힌트: ${esc(event.word)} · ${countLabel(event.count)}` : event.type === 'pass' ? '차례 마침' : `${esc(event.word)} → ${LABELS[event.role]}`}</li>`).join('') || '<li>아직 기록이 없습니다.</li>'}</ol></details>`;
    if (focus) root.querySelector(focus)?.focus({preventScroll: true});
  }
  function onClick(event) {
    const button = event.target.closest('button');
    if (!button || !root.contains(button) || button.disabled) return;
    if (button.hasAttribute('data-start')) {
      game = createGame({first: $('first').value});
      root.querySelector('[data-screen="setup"]').hidden = true;
      root.querySelector('[data-screen="play"]').hidden = false;
      draw('[data-action="key"]'); return;
    }
    if (!game) return;
    if (button.hasAttribute('data-card')) {selected = Number(button.dataset.card); draw('[data-action="guess"]'); return;}
    const action = button.dataset.action;
    try {
      error = '';
      if (action === 'key') {handoff = false; keyVisible = true; draw();}
      if (action === 'toggle-key') {keyVisible = !keyVisible; draw('[data-action="toggle-key"]');}
      if (action === 'guess' || action === 'pass') {
        const previous = game;
        if (action === 'guess') {
          const card = game.cards[selected];
          game = guess(game, selected);
          lastResult = `‘${card.word}’ → ${LABELS[card.role]}.`;
        } else {game = endTurn(game); lastResult = `${LABELS[previous.turn]}이 차례를 마쳤습니다.`;}
        selected = null; keyVisible = false; handoff = game.phase === 'clue'; draw(handoff ? '[data-action="key"]' : '');
        if (game.winner) report(root, 'draw', 0);
      }
    } catch (err) {error = err.message; draw();}
  }
  function onSubmit(event) {
    if (!event.target.matches('[data-cn="clue-form"]')) return;
    event.preventDefault();
    const data = new FormData(event.target);
    try {game = giveClue(game, data.get('word'), Number(data.get('count'))); keyVisible = false; selected = null; error = ''; lastResult = ''; draw();}
    catch (err) {const el = root.querySelector('.cn-error'); el.textContent = err.message;}
  }
  // Hide a leader's key whenever the tab loses visibility or focus.
  function conceal() {if (game && game.phase === 'clue' && !handoff) {handoff = true; keyVisible = false; draw();}}
  root.addEventListener('click', onClick); root.addEventListener('submit', onSubmit);
  window.addEventListener('blur', conceal); document.addEventListener('visibilitychange', conceal);
  return () => {disposed = true; root.removeEventListener('click', onClick); root.removeEventListener('submit', onSubmit); window.removeEventListener('blur', conceal); document.removeEventListener('visibilitychange', conceal);};
}
