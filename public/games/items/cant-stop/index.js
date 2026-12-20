import * as engine from './engine.js';
import {computerAction} from './ai.js';
import {orbitBoard} from './view.js';
import {practice,report} from '../../runtime.js';
export const meta={id:'cant-stop',title:'궤도 항해',type:'games',category:'duel',mark:'✧',summary:'주사위 5개 중 3개로 목표를 만드는 우주 항해. 목표가 높아질수록 커지는 위험을 계산하고, 연료를 확보해 8라운드의 최고 점수에 도전하세요.'};
export function render(){return `<section class="orbit-game"><div data-screen="setup"><h1>궤도 항해</h1><p>주사위를 조합하고, 위험을 계산하고, 멈출 때를 선택하세요.</p><label>선공<select data-cs="first"><option value="0">나부터</option><option value="random">무작위</option></select></label><div data-cs-slot><input data-cs="count" type="hidden" value="2"><input data-cs="type0" type="hidden" value="human"><input data-cs="name0" type="hidden" value="나"></div><div data-cs-slot><label>컴퓨터 수준<select data-cs="type1"><option value="easy">쉬움</option><option value="normal" selected>보통</option><option value="hard">어려움</option></select></label><input data-cs="name1" type="hidden" value="컴퓨터"></div><button data-cs="start">게임 시작</button></div><div data-screen="play" hidden><div data-cs="table"></div><p data-cs="hint"></p><section><ol data-cs="log"></ol></section></div><details class="cs-rules"><summary>궤도 항해 게임 규칙</summary><ol><li>각자 8턴씩 항해합니다. 항로별 시작 목표는 3·5·7·9, 연료당 점수는 1·2·3·5입니다.</li><li>항로를 고른 뒤 주사위 5개를 굴립니다. 서로 다른 세 주사위로 a + b − c를 만들어 목표값과 정확히 일치하는 식을 고릅니다.</li><li>성공하면 임시 연료 +1, 다음 목표 +1입니다. 주사위 위치가 다르면 같은 눈도 쓸 수 있습니다. 목표 11까지 성공하면 자동 귀환합니다.</li><li>멈추면 연료 × 항로 배율을 점수로 확보합니다. 실패하면 이번 턴의 연료를 잃습니다. 이미 확보한 점수는 유지됩니다.</li><li>보급권은 게임 전체에 2장입니다. 실패했을 때 한 장으로 주사위 하나를 다시 굴릴 수 있습니다. 재실패해도 보급권은 소비됩니다.</li><li>8턴 후 점수가 높으면 승리, 동점은 무승부입니다. 실패 확률 도우미는 연습에서만 표시합니다.</li></ol></details></section>`;}
export function mount(root){
  const $=key=>root.querySelector('[data-cs="'+key+'"]');let g,disposed=false,timer,finished=false;
  function act(a){const next=a.type==='route'?engine.selectRoute(g,a.index):a.type==='roll'?engine.roll(g):a.type==='choose'?engine.choose(g,a.index):a.type==='stop'?engine.stop(g):a.type==='pass'?engine.pass(g):a.type==='rescue'?engine.rescue(g,a.index,1+Math.floor(Math.random()*6)):g;if(next===g)return;g=next;draw();}
  function draw(){
    if(disposed||!g)return;clearTimeout(timer);$('table').innerHTML=orbitBoard(engine.publicView(g),{seat:0});
    $('hint').textContent=practice(root)&&g.target!==null?'다음 굴림 실패 확률 '+(engine.bustChance(g)*100).toFixed(1)+'%':'';
    $('log').innerHTML=g.log.map(e=>'<li>'+(e.player===0?'나':'컴퓨터')+' · '+(e.kind==='bank'?'확보 +'+e.points+'점':'연료 소실')+'</li>').join('');
    if(g.winner!==null){if(!finished){finished=true;report(root,g.winner==='draw'?'draw':g.winner===0?'win':'loss',g.players[0].score);}return;}
    if(engine.isComputer(g))timer=setTimeout(()=>{if(!disposed){const a=computerAction(g,g.players[g.turn].type);if(a)act(a);}},650);
  }
  function click(e){
    const b=e.target.closest('button');if(!b||b.disabled)return;
    if(b.matches('[data-cs="start"]')){g=engine.createGame({players:[{name:$('name0').value,type:'human'},{name:$('name1').value,type:$('type1').value}],first:$('first').value==='random'?Math.floor(Math.random()*2):0});root.querySelector('[data-screen="setup"]').hidden=true;root.querySelector('[data-screen="play"]').hidden=false;draw();}
    else if(b.dataset.move&&g&&!engine.isComputer(g))act(JSON.parse(b.dataset.move));
  }
  root.addEventListener('click',click);return ()=>{disposed=true;clearTimeout(timer);root.removeEventListener('click',click);};
}
