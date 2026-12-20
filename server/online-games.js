import { randomInt } from 'node:crypto';
import * as bw from '../public/games/items/black-white/engine.js';
import * as ut from '../public/games/items/ultimate-ttt/engine.js';
import * as db from '../public/games/items/dots-boxes/engine.js';
import * as hs from '../public/games/items/hidden-square/engine.js';
import * as cs from '../public/games/items/cant-stop/engine.js';
import * as gt from '../public/games/items/graph-territory/engine.js';
import * as bs from '../public/games/items/battleship/engine.js';
import * as cb from '../public/games/items/code-breaker/engine.js';
import * as bb from '../public/games/items/function-blackbox/engine.js';
import * as xb from '../public/games/items/coord-baseball/engine.js';

export const onlineGames = new Set(['black-white','ultimate-ttt','dots-boxes','hidden-square','cant-stop','graph-territory','battleship','code-breaker','function-blackbox','coord-baseball']);
const rng = () => randomInt(0, 2 ** 32) / 2 ** 32;
export const pack = state => JSON.stringify(state, (_,value) => value instanceof Map ? {$map:[...value]} : value);
export const unpack = text => JSON.parse(text, (_,value) => value?.$map ? new Map(value.$map) : value);
const invalid = message => { throw Object.assign(new Error(message), {status:400}); };
const expect = (ok,message='지금은 할 수 없는 수입니다.') => {if(!ok)invalid(message);};
const integer = (n,min,max) => Number.isInteger(n) && n>=min && n<=max;
const choose = (value,allowed,fallback) => allowed.includes(value) ? value : fallback;
export function gameOptions(id, input={}) {
  if (!onlineGames.has(id)) invalid('온라인 대전을 지원하지 않는 게임입니다.');
  expect(input && typeof input==='object' && !Array.isArray(input),'경기 설정을 확인하세요.');
  const common={first:choose(input.first,[0,1,'random'],0)};
  if(id==='dots-boxes')return {...common,size:choose(input.size,[3,4,5,6],4)};
  if(id==='hidden-square')return {...common,size:choose(input.size,[5,6,7,8],6)};
  if(id==='graph-territory')return {...common,unit:choose(input.unit,Object.keys(gt.UNITS),'linear'),rounds:choose(input.rounds,[3,5,8],5),obstacles:choose(input.obstacles,[4,8,12],8),bonus:input.bonus!==false};
  if(id==='battleship')return {...common,board:choose(input.board,['q1','center'],'q1'),laser:choose(input.laser,[0,2,3,5],3),sonar:choose(input.sonar,[0,2,3,5],3)};
  if(id==='code-breaker')return {...common,colors:choose(input.colors,[4,5,6,7,8],6),pegs:choose(input.pegs,[3,4,5],4),rows:choose(input.rows,[8,10,12],10),rounds:choose(input.rounds,[1,2,3],1),dup:input.dup!==false};
  if(id==='coord-baseball'){const dim=choose(input.dim,[2,3],2),range=choose(input.range,Object.keys(xb.RANGES),'0-9');return {...common,dim,range,rows:choose(input.rows,[6,7,8,9,10,11,12,13,15,'auto'],'auto')};}
  if(id==='function-blackbox')return {level:choose(String(input.level),['1','2','3','u'],'2'),range:choose(input.range,[5,9],5)};
  return common;
}
export function startGame(id,options,names) {
  const first=options.first==='random'?randomInt(2):(options.first || 0),players=names.map(name=>({name,type:'human'}));
  let data;
  switch(id) {
    case 'black-white': data=bw.createGame({mode:'two',names,firstLeader:first});break;
    case 'ultimate-ttt': data=ut.createGame({mode:'two',names:{X:names[0],O:names[1]}});break;
    case 'dots-boxes': data=db.createGame({rows:options.size,names:{A:names[0],B:names[1]},first:first?'B':'A'});break;
    case 'hidden-square': data=hs.createGame({n:options.size,names:{A:names[0],B:names[1]},first:first?'B':'A'});break;
    case 'cant-stop': data=cs.createGame({players,first});break;
    case 'graph-territory': data=gt.createGame({...options,players,first,rng});break;
    case 'battleship': data={board:bs.BOARDS[options.board],sides:[null,null],turn:first,phase:'place',charges:[{laser:options.laser,sonar:options.sonar},{laser:options.laser,sonar:options.sonar}],turns:[0,0],last:[null,null]};break;
    case 'code-breaker': data={index:0,total:options.rounds,first,turn:first,phase:'secret',secrets:[null,null],histories:[[],[]],solved:[false,false],scores:[0,0],last:null};break;
    // Each player hides a point for the other. Guess histories (point + verdict) are public; secrets are not.
    case 'coord-baseball': data={phase:'secret',first,turn:first,secrets:[null,null],histories:[[],[]],solved:[null,null]};break;
    // Both players solve the same server-generated polynomial. Neither receives its coefficients.
    case 'function-blackbox': data={secret:bb.randomPoly(options.level,options.range,rng),players:[0,1].map(()=>({points:[],wrong:0,done:false,solved:false,cost:0})),phase:'solve'};break;
    default: invalid('알 수 없는 게임입니다.');
  }
  return {data,winner:null,scores:[0,0]};
}
export function whoseTurn(id,state) {
  const g=state.data;
  if(state.winner!==null)return null;
  if(id==='black-white')return bw.activePlayer(g);
  if(id==='ultimate-ttt')return g.turn==='X'?0:1;
  if(id==='dots-boxes'||id==='hidden-square')return g.turn==='A'?0:1;
  if(id==='cant-stop'||id==='graph-territory')return g.turn;
  if(id==='battleship')return g.phase==='place'?null:g.turn;
  if(id==='coord-baseball')return g.phase==='guess'?g.turn:null;
  if(id==='code-breaker')return g.phase==='guess'?g.turn:null;
  return null;
}
function setNativeWinner(state,winner) { if(winner!==null && winner!==undefined)state.winner=winner==='draw'?-1:typeof winner==='number'?winner:['X','A'].includes(winner)?0:1; }
export function moveGame(id,current,options,seat,action) {
  if(id==='cant-stop')expect(current.data?.rulesVersion===2,'이전 규칙의 경기입니다. 새 방을 만들어 주세요.');
  expect(current.winner===null,'이미 끝난 경기입니다.');
  expect(action && typeof action.type==='string');
  const state=structuredClone(current),g=state.data,turn=whoseTurn(id,state);
  if(turn!==null)expect(turn===seat,'상대의 차례입니다.');
  switch(id) {
    case 'black-white': {
      expect(['play','next'].includes(action.type));
      if(action.type==='next')expect(g.phase==='result' && seat===g.nextLeader,'다음 선 플레이어가 라운드를 시작합니다.');
      const next=bw.transition(g,{type:action.type,player:seat,tile:action.tile});expect(next!==g);state.data=next;setNativeWinner(state,next.winner);state.scores=next.scores;break;
    }
    case 'ultimate-ttt':expect(action.type==='play' && integer(action.board,0,8) && integer(action.cell,0,8));state.data=ut.play(g,action.board,action.cell);expect(state.data!==g);setNativeWinner(state,state.data.winner);state.scores=[state.data.boards.filter(b=>b==='X').length,state.data.boards.filter(b=>b==='O').length];break;
    case 'dots-boxes':expect(action.type==='play' && integer(action.edge,0,g.lines.length-1));state.data=db.play(g,action.edge);expect(state.data!==g);setNativeWinner(state,state.data.winner);state.scores=[db.scores(state.data).A,db.scores(state.data).B];break;
    case 'hidden-square':expect(action.type==='play' && integer(action.point,0,g.stones.length-1));state.data=hs.play(g,action.point);expect(state.data!==g);setNativeWinner(state,state.data.winner);state.scores=[state.data.stones.filter(s=>s==='A').length,state.data.stones.filter(s=>s==='B').length];break;
    case 'cant-stop': {
      const next=action.type==='route'&&integer(action.index,0,3)?cs.selectRoute(g,action.index):action.type==='roll'?cs.roll(g,cs.rollDice(rng)):action.type==='choose'&&integer(action.index,0,g.options.length-1)?cs.choose(g,action.index):action.type==='stop'?cs.stop(g):action.type==='pass'?cs.pass(g):action.type==='rescue'&&integer(action.index,0,4)?cs.rescue(g,action.index,randomInt(1,7)):g;
      expect(next!==g);state.data=next;setNativeWinner(state,next.winner);state.scores=next.players.map(p=>p.score);break;
    }
    case 'graph-territory': {
      expect(action.type==='draw' && gt.UNITS[g.unit].families.includes(action.family));
      const params={};
      for(const spec of gt.FAMILIES[action.family].params) {
        const raw=action.params?.[spec.key];expect(typeof raw==='string' && raw.length<=25,'계수를 올바르게 입력하세요.');
        const r=gt.parseRational(raw,{pi:!!spec.pi});expect(r && Number.isSafeInteger(r.n) && Number.isSafeInteger(r.d) && r.d>0,'유효한 유리수 계수를 입력하세요.');params[spec.key]=r;
      }
      const move={family:action.family,params};const error=gt.validateMove(move);if(error)invalid(error);
      state.data=gt.playMove(g,move);state.scores=state.data.players.map(p=>p.score);if(state.data.finished){const w=gt.winners(state.data);state.winner=w.length===1?w[0]:-1;}break;
    }
    case 'battleship': {
      if(g.phase==='place') {
        expect(!g.sides[seat],'이미 함대를 배치했습니다.');let ships=[];
        if(action.type==='random-fleet')ships=bs.randomFleet(g.board,rng);
        else {
          expect(action.type==='fleet' && Array.isArray(action.ships) && action.ships.length===bs.FLEET.length,'함대 5척을 배치하세요.');
          for(let i=0;i<bs.FLEET.length;i++) {const s=action.ships[i],spec=bs.FLEET[i];expect(integer(s.x,g.board.lo,g.board.hi) && integer(s.y,g.board.lo,g.board.hi) && ['h','v'].includes(s.dir),'함대 좌표를 확인하세요.');const cells=bs.shipCells(s.x,s.y,spec.len,s.dir);expect(bs.canPlace(g.board,ships,cells),'함대가 겹치거나 바다 밖에 있습니다.');ships.push({...spec,cells,dir:s.dir});}
        }
        g.sides[seat]=bs.createSide(g.board,ships);if(g.sides.every(Boolean))g.phase='attack';break;
      }
      const enemy=g.sides[1-seat],charge=g.charges[seat];let points;
      if(action.type==='fire') {expect(integer(action.x,g.board.lo,g.board.hi)&&integer(action.y,g.board.lo,g.board.hi));points=[[action.x,action.y]];}
      else if(action.type==='polar') {const numeric=text=>{expect(typeof text==='string'&&text.length<=80);const {fn,vars}=bs.parseExpression(text);expect(!vars.length);const v=fn({});expect(Number.isFinite(v));return v;};const r=numeric(action.r),theta=numeric(action.theta);expect(r>=0 && r<100);const p=bs.polarToPoint(r,theta);expect(p.exact && bs.inBoard(g.board,p.gx,p.gy),'바다의 정수 격자점에 해당하는 극좌표를 입력하세요.');points=[[p.gx,p.gy]];}
      else if(action.type==='laser') {expect(charge.laser>0 && typeof action.equation==='string' && action.equation.length<=100);points=bs.laserPoints(bs.parseRelation(action.equation,['=']),g.board);expect(points.length,'그래프가 지나는 격자점이 없습니다.');charge.laser--;}
      else if(action.type==='sonar') {expect(charge.sonar>0 && Array.isArray(action.equations) && action.equations.length>=1 && action.equations.length<=2);const rels=action.equations.map(text=>{expect(typeof text==='string'&&text.length<=100);return bs.parseRelation(text,['<','>','<=','>=']);});points=bs.regionPoints(rels,g.board);expect(points.length,'탐지 영역 안에 격자점이 없습니다.');charge.sonar--;g.last[seat]={kind:'sonar',count:bs.sonarCount(enemy,points)};}
      else invalid('알 수 없는 무기입니다.');
      if(action.type!=='sonar') {expect(points.some(([x,y])=>!enemy.shots.has(bs.key(x,y))),'이미 포격한 위치입니다.');const result=bs.fireAt(enemy,points);g.last[seat]={kind:action.type,hits:result.hits,sunk:result.sunk.map(s=>s.name)};}
      g.turns[seat]++;state.scores=g.sides.map((_,i)=>bs.hitCount(g.sides[1-i]));state.winner=bs.matchWinner(g.turns,state.scores);if(state.winner===null)g.turn=1-seat;break;
    }
    case 'code-breaker': {
      const validCode=code=>Array.isArray(code)&&code.length===options.pegs&&code.every(n=>integer(n,0,options.colors-1))&&(options.dup||new Set(code).size===code.length);
      if(g.phase==='secret') {
        expect(!g.secrets[seat],'이미 비밀 코드를 정했습니다.');
        expect(action.type==='secret' && validCode(action.code),'조건에 맞는 비밀 코드를 정하세요.');
        g.secrets[seat]=action.code.slice();if(g.secrets.every(Boolean))g.phase='guess';
      } else if(g.phase==='guess') {
        expect(action.type==='guess' && validCode(action.code),'모든 색 핀을 채우세요.');
        const feedback=cb.score(g.secrets[1-seat],action.code);
        g.histories[seat].push({code:action.code.slice(),feedback});
        g.solved[seat]=feedback.black===options.pegs;
        // Finish each pair of guesses before deciding the result, giving both equal chances.
        if(seat===g.first)g.turn=1-seat;
        else if(g.solved.some(Boolean)||g.histories[seat].length>=options.rows) {
          const winner=g.solved[0]===g.solved[1]?-1:g.solved[0]?0:1;
          if(winner!==-1)g.scores[winner]++;
          g.last={winner,solved:g.solved.slice(),turns:g.histories.map(h=>h.length),secrets:g.secrets.map(c=>c.slice())};
          g.phase='round-result';
          if(g.index+1===g.total)state.winner=g.scores[0]===g.scores[1]?-1:g.scores[0]>g.scores[1]?0:1;
        } else g.turn=g.first;
      } else {
        expect(action.type==='next' && seat===g.first,'이번 라운드의 선공이 다음 라운드를 시작합니다.');
        g.index++;g.first=1-g.first;g.turn=g.first;g.phase='secret';g.secrets=[null,null];g.histories=[[],[]];g.solved=[false,false];g.last=null;
      }
      state.scores=g.scores.slice();break;
    }
    case 'coord-baseball': {
      const {lo,hi}=xb.RANGES[options.range],rows=xbRows(options);
      const validPoint=p=>Array.isArray(p)&&p.length===options.dim&&xb.inRange(p,lo,hi)&&xb.distinct(p);
      if(g.phase==='secret') {
        expect(!g.secrets[seat],'이미 정답을 숨겼습니다.');
        if(action.type==='random-secret')g.secrets[seat]=xb.randomPoint(options.dim,lo,hi,rng);
        else {expect(action.type==='secret'&&validPoint(action.point),'성분이 모두 다른 범위 안의 정수 좌표를 정하세요.');g.secrets[seat]=action.point.slice();}
        if(g.secrets.every(Boolean)){g.phase='guess';g.turn=g.first;}
        break;
      }
      expect(action.type==='guess'&&validPoint(action.point),'성분이 모두 다른 범위 안의 정수 좌표를 부르세요.');
      const mine=g.histories[seat];expect(!mine.some(h=>xb.pointKey(h.point)===xb.pointKey(action.point)),'이미 불렀던 점입니다.');
      const fb=xb.score(g.secrets[1-seat],action.point);mine.push({point:action.point.slice(),fb});
      if(fb.s===options.dim)g.solved[seat]=mine.length;
      state.scores=g.histories.map(h=>h.length);
      // A round ends after the second player moves, so both always get the same number of guesses.
      if(seat===g.first){g.turn=1-g.first;break;}
      const [a,b]=[g.solved[g.first]!==null,g.solved[1-g.first]!==null];
      if(a||b){state.winner=a&&b?-1:a?g.first:1-g.first;state.reason=a&&b?'같은 횟수로 맞힘':`${mine.length}번째 추측에서 결판`;g.phase='finished';}
      else if(mine.length>=rows){state.winner=-1;state.reason='둘 다 기회 안에 맞히지 못함';g.phase='finished';}
      else g.turn=g.first;
      break;
    }
    case 'function-blackbox': {
      const p=g.players[seat];expect(!p.done,'이미 풀이를 마쳤습니다.');
      if(action.type==='query') {expect(integer(action.x,-10,10),'x는 -10~10의 정수입니다.');expect(!p.points.some(point=>point.x===action.x),'이미 질문한 x입니다.');p.points.push({x:action.x,y:bb.evalPoly(g.secret,action.x)});}
      else if(action.type==='guess') {expect(Array.isArray(action.coeffs)&&action.coeffs.length>=1&&action.coeffs.length<=5&&action.coeffs.every(n=>integer(n,-20,20)),'계수는 -20~20의 정수로 입력하세요.');if(bb.samePoly(action.coeffs,g.secret)){p.done=true;p.solved=true;}else{p.wrong++;if(p.wrong>=30)p.done=true;}}
      else if(action.type==='giveup')p.done=true;
      else invalid('알 수 없는 동작입니다.');
      p.cost=p.points.length+p.wrong;state.scores=g.players.map(p=>p.cost);
      if(g.players.every(p=>p.done)){const [a,b]=g.players.map(p=>p.solved?p.cost:Infinity);state.winner=a===b?-1:a<b?0:1;g.phase='finished';}break;
    }
  }
  return state;
}
export function gameView(id,state,seat,options) {
  const g=state.data,base={winner:state.winner,scores:state.scores,turn:whoseTurn(id,state),reason:state.reason || null};
  // Construct projections explicitly for games containing private information.
  if(id==='black-white')return {...base,phase:g.phase,round:g.round,leader:g.leader,nextLeader:g.nextLeader,hand:g.hands[seat],counts:[bw.colorCounts(g,0),bw.colorCounts(g,1)],lead:g.lead?{player:g.lead.player,color:bw.colorOf(g.lead.tile)}:null,last:g.history.length?{winner:g.history.at(-1).winner,colors:g.history.at(-1).tiles.map(bw.colorOf)}:null};
  if(id==='battleship')return {...base,phase:g.phase,board:g.board,turns:g.turns.slice(),turnLimit:bs.TURN_LIMIT,placed:g.sides.map(Boolean),own:g.sides[seat]?{ships:g.sides[seat].ships,shots:[...g.sides[seat].shots]}:null,enemy:g.sides[1-seat]?{shots:[...bs.attackerView(g.sides[1-seat])],remaining:bs.shipCellTotal(g.sides[1-seat])-bs.hitCount(g.sides[1-seat])}:null,charges:g.charges[seat],last:g.last[seat]};
  if(id==='code-breaker')return {...base,...cbPublic(g),secret:g.secrets[seat]};
  if(id==='coord-baseball')return {...base,...xbPublic(g,options,state),secret:g.secrets[seat]};
  if(id==='function-blackbox')return {...base,phase:g.phase,level:options.level,own:g.players[seat],done:g.players.map(p=>p.done),scores:state.winner===null?null:state.scores,answer:state.winner!==null?g.secret:null};
  if(id==='ultimate-ttt')return {...base,cells:g.cells,boards:g.boards,active:g.active};
  if(id==='dots-boxes')return {...base,rows:g.rows,cols:g.cols,lines:g.lines,boxes:g.boxes};
  if(id==='hidden-square')return {...base,n:g.n,stones:g.stones,winSquares:g.winSquares};
  if(id==='cant-stop')return {...cs.publicView(g),...base};
  if(id==='graph-territory')return {...base,unit:g.unit,board:g.board,targets:g.targets,obstacles:g.obstacles,graphs:g.graphs,moves:g.moves,rounds:g.rounds,last:g.last?{player:g.last.player,ok:g.last.ok,points:g.last.points}:null};
  invalid('알 수 없는 게임입니다.');
}

// A broadcast is a third, public view. Never combine the two private player views.
export function broadcastView(id,state,options) {
  const g=state.data,base={winner:state.winner,scores:state.scores,turn:whoseTurn(id,state),reason:state.reason||null};
  if(id==='black-white')return {...base,phase:g.phase,round:g.round,leader:g.leader,counts:[bw.colorCounts(g,0),bw.colorCounts(g,1)],lead:g.lead?{player:g.lead.player,color:bw.colorOf(g.lead.tile)}:null,last:g.history.length?{winner:g.history.at(-1).winner,colors:g.history.at(-1).tiles.map(bw.colorOf)}:null};
  if(id==='battleship')return {...base,phase:g.phase,board:g.board,turns:g.turns.slice(),turnLimit:bs.TURN_LIMIT,placed:g.sides.map(Boolean),seas:g.sides.map(side=>side?{shots:[...bs.attackerView(side)],remaining:bs.shipCellTotal(side)-bs.hitCount(side)}:null)};
  if(id==='code-breaker')return {...base,...cbPublic(g)};
  if(id==='coord-baseball')return {...base,...xbPublic(g,options,state)};
  if(id==='function-blackbox')return {...base,scores:state.winner===null?null:state.scores,phase:g.phase,level:options.level,done:g.players.map(p=>p.done),...(state.winner!==null?{answer:g.secret,results:g.players.map(p=>({cost:p.cost,wrong:p.wrong,solved:p.solved,points:p.points}))}:{})};
  return gameView(id,state,0,options);
}

export const xbRows = options => options.rows==='auto' ? xb.RECOMMENDED_ROWS[options.dim][options.range] : options.rows;
// Shared by both player views and the broadcast: never includes an unfinished secret.
function xbPublic(g,options,state) {
  const {lo,hi}=xb.RANGES[options.range];
  return {phase:g.phase,dim:options.dim,lo,hi,rows:xbRows(options),first:g.first,placed:g.secrets.map(Boolean),histories:g.histories,solved:g.solved,answers:state.winner!==null&&g.secrets.every(Boolean)?g.secrets:null};
}

// Only completed rounds reveal both codes to spectators and opponents.
function cbPublic(g) {
  return {phase:g.phase,index:g.index,total:g.total,first:g.first,placed:g.secrets.map(Boolean),histories:g.histories,last:g.last};
}
