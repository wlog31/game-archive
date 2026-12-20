import {createGame,giveClue,submitGuess,nextRound,LABELS,TEAMS} from './engine.js';
import {report} from '../../runtime.js';
export const meta={id:'codenames',title:'말의 공명',category:'party',type:'games',mark:'≋',summary:'같은 단어판, 서로 다른 연결. 두 팀이 12개 단어 속 목표 3개를 짧은 비유로 전하고, 5라운드 동안 마음이 통하는 순간을 쌓는 팀 게임.'};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function render(){return `<section class="resonance"><div data-screen="setup"><h1>말의 공명</h1><p>해 팀과 달 팀을 만들고 설명자와 추리하는 팀원을 정하세요. 팀마다 2명 이상, 한 기기를 번갈아 사용합니다.</p><button class="primary" data-start>두 팀 준비 완료</button></div><section data-screen="play" hidden><div data-cn="table"></div></section><details class="cn-rules"><summary>말의 공명 게임 규칙</summary><ol><li>매 라운드 공용 단어 12개와 각 팀만의 목표 단어 3개를 새로 뽑습니다. 양 팀의 목표는 겹칠 수 있습니다.</li><li>해 팀 설명자, 달 팀 설명자 순서로 팀원에게 보이지 않게 목표를 확인하고 최대 4어절·40자의 비유를 입력합니다. 숫자·기호·단어판의 단어는 직접 쓸 수 없습니다. 뜻이 연결되는 하나의 표현으로 전달하세요.</li><li>양 팀의 힌트가 준비되면 해 팀, 달 팀 순서로 추리합니다. 각 팀은 자기 힌트만 보고 서로 다른 단어 3개를 한 번에 선택합니다. 상대 팀의 선택은 결과까지 가립니다.</li><li>양 팀이 선택한 뒤 정답을 동시에 공개합니다. 정답 하나당 1점, 3개 모두 정답이면 추가 2점입니다. 5라운드 합계로 승부하며 동점은 무승부입니다.</li><li>매 라운드 설명자를 바꿔 보세요. 팀 대전은 개인 전적·순위·코인에 반영하지 않습니다. 탭·창을 옮기면 설명자의 목표를 가립니다.</li></ol></details></section>`;}
export function mount(root){
  const table=root.querySelector('[data-cn="table"]');let g,visible=false,entered=false,selected=[],clueDraft='',error='',disposed=false,done=false;
  function draw(){
    if(disposed||!g)return;const result=['result','over'].includes(g.phase),clue=g.phase==='clue',seat=TEAMS.indexOf(g.turn),team=LABELS[g.turn];
    let html='<div class="res-score">'+TEAMS.map((t,i)=>'<article class="'+(g.turn===t?'active':'')+'"><span>'+LABELS[t]+'</span><strong>'+g.scores[i]+'점</strong></article>').join('')+'<p>'+g.round+' / 5 ROUND</p></div>';
    if(result){
      const last=g.history.at(-1);html+='<h2>'+(g.phase==='over'?(g.winner==='draw'?'두 팀 무승부':LABELS[g.winner]+' 승리'):'이번 라운드 결과')+'</h2><div class="res-results">'+TEAMS.map((t,i)=>'<article><h3>'+LABELS[t]+' · +'+last.points[i]+'점</h3><p>힌트: '+esc(last.clues[i])+'</p><p>목표: '+last.targets[i].map(n=>esc(last.cards[n])).join(' · ')+'</p><p>선택: '+last.guesses[i].map(n=>esc(last.cards[n])+(last.targets[i].includes(n)?' ✓':' ×')).join(' · ')+'</p></article>').join('')+'</div>'+(g.phase==='result'?'<button class="primary" data-cn-action="next">새 단어판으로 다음 라운드</button>':'<button class="primary" data-return>다시 준비하기</button>');
    }else if(!entered){
      html+='<div class="res-handoff"><span>≋</span><h2>'+team+' '+(clue?'설명자':'추리 팀원')+'에게 기기를 건네세요</h2><p>'+(clue?'설명자만 목표를 확인하세요. 팀원은 화면을 보지 마세요.':'자기 팀의 힌트를 보고 세 단어를 함께 고르세요.')+'</p><button class="primary" data-cn-action="enter">'+(clue?'설명자입니다 · 목표 확인':'팀원 준비 완료 · 추리 시작')+'</button></div>';
    }else{
      html+='<h2>'+team+' · '+(clue?'세 단어의 연결을 표현하세요':'힌트에서 세 단어를 찾으세요')+'</h2>'+(clue?'<p>설명자 전용 · 목표 3개만 빛납니다.</p><button class="secondary" data-cn-action="hide">목표 가리고 기기 잠그기</button>':'<div class="res-clue"><small>우리 팀 힌트</small><strong>'+esc(g.clues[seat])+'</strong></div>');
      html+='<div class="res-board" role="group" aria-label="공용 단어 12개">'+g.cards.map((word,i)=>{const tag=clue?'div':'button';return '<'+tag+' class="res-word '+(clue&&visible&&g.targets[seat].includes(i)?'target':'')+' '+(selected.includes(i)?'selected':'')+'" data-cn-card="'+i+'" '+(clue?'':'type="button" aria-pressed="'+selected.includes(i)+'"')+'><small>'+String(i+1).padStart(2,'0')+'</small><b>'+esc(word)+'</b>'+(clue&&visible&&g.targets[seat].includes(i)?'<span>우리 목표</span>':'')+'</'+tag+'>';}).join('')+'</div>';
      html+=clue?'<div class="res-clue-entry" data-cn="clue-form"><label>최대 4어절의 비유<input name="phrase" maxlength="40" autocomplete="off" value="'+esc(clueDraft)+'" placeholder="예: 어둠 속 길잡이" aria-describedby="res-clue-error"></label><button type="button" class="primary" data-cn-action="clue">목표 가리고 힌트 확정</button></div>':'<p>'+selected.length+' / 3개 선택</p><button type="button" class="primary" data-cn-action="guess" '+(selected.length!==3?'disabled':'')+'>세 단어 선택 확정 · 다음 팀에 전달</button>';
    }
    html+='<p class="res-error" id="res-clue-error" role="alert">'+esc(error)+'</p><details><summary>라운드 기록</summary><ol>'+g.history.map(h=>'<li>'+h.round+'라운드 · 해 팀 +'+h.points[0]+' / 달 팀 +'+h.points[1]+'</li>').join('')+'</ol></details>';table.innerHTML=html;
  }
  function conceal(){if(g?.phase==='clue'&&entered){visible=false;entered=false;draw();}}
  function click(e){const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.hasAttribute('data-start')){g=createGame();clueDraft='';root.querySelector('[data-screen="setup"]').hidden=true;root.querySelector('[data-screen="play"]').hidden=false;draw();return;}
    if(!g)return;error='';
    if(b.hasAttribute('data-cn-card')){const n=+b.dataset.cnCard;if(selected.includes(n))selected=selected.filter(i=>i!==n);else if(selected.length<3)selected.push(n);draw();return;}
    try{const a=b.dataset.cnAction;
      if(a==='enter'){entered=true;visible=g.phase==='clue';draw();}
      if(a==='hide')conceal();
      if(a==='clue')confirmClue();
      if(a==='guess'){g=submitGuess(g,selected);selected=[];visible=false;entered=false;draw();if(g.phase==='over'&&!done){done=true;report(root,'draw',0);}}
      if(a==='next'){g=nextRound(g);entered=false;visible=false;selected=[];clueDraft='';draw();}
    }catch(err){error=err.message;draw();}
  }
  function confirmClue(){if(g?.phase!=='clue'||!entered)return;clueDraft=table.querySelector('[name="phrase"]').value;try{g=giveClue(g,clueDraft);clueDraft='';entered=false;visible=false;error='';draw();}catch(err){error=err.message;table.querySelector('.res-error').textContent=error;}}
  function input(e){if(e.target.matches('[data-cn="clue-form"] input'))clueDraft=e.target.value;}
  function keydown(e){if(e.key==='Enter'&&!e.isComposing&&e.target.matches('[data-cn="clue-form"] input')){e.preventDefault();confirmClue();}}
  root.addEventListener('click',click);root.addEventListener('input',input);root.addEventListener('keydown',keydown);window.addEventListener('blur',conceal);document.addEventListener('visibilitychange',conceal);
  return ()=>{disposed=true;root.removeEventListener('click',click);root.removeEventListener('input',input);root.removeEventListener('keydown',keydown);window.removeEventListener('blur',conceal);document.removeEventListener('visibilitychange',conceal);};
}
