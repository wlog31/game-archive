const root=document.querySelector('#game');
const send=(type,data={})=>parent.postMessage({type,...data},location.origin);
let cleanup, started=false, finished=false, module, context;
const prefixes={'black-white':'bw','ultimate-ttt':'ut','dots-boxes':'db','cant-stop':'cs','graph-territory':'gt','hidden-square':'hs','lights-out':'lo','function-blackbox':'bb','code-breaker':'cb','battleship':'bs','money-bug':'mb','codenames':'cn','coord-baseball':'xb'};
const $=key=>root.querySelector(`[data-${prefixes[context.id]}="${key}"]`);
function set(key,value) {const el=$(key); if(el){el.value=String(value);el.dispatchEvent(new Event('change',{bubbles:true}));}}
function settings() {return [...root.querySelectorAll('[data-screen="setup"] input,[data-screen="setup"] select')].filter(e=>!e.disabled).map(e=>({key:e.getAttribute(`data-${prefixes[context.id]}`) || e.name,value:e.type==='checkbox'?e.checked:e.value}));}
const aux={
 'black-white':['.bw-helper','[data-bw="history"]@section'],
 'ultimate-ttt':['.ut-side','[data-ut="hint"]'],
 'dots-boxes':['.db-side','[data-db="hint"]'],
 'cant-stop':['[data-cs="log"]@section','[data-cs="hint"]'],
 'graph-territory':['[data-gt="log"]@section'],
 'hidden-square':['.hs-side','[data-hs="hint"]','[data-hs="helper"]@label'],
 'lights-out':['.lo-side','[data-lo="hint"]','[data-lo="solution"]','[data-lo="edit"]','[data-lo="reset"]'],
 'function-blackbox':['[data-bb="diff"]@section','[data-bb="clues"]@section','[data-bb="guess-check"]'],
 'code-breaker':['.cb-side','[data-cb="hint"]'],
 'coord-baseball':['.xb-side','[data-xb="hint"]'],
 'battleship':['.bs-side','[data-bs="polar-preview"]','[data-bs="laser-preview"]','[data-bs="sonar-preview"]'],
 'money-bug':['.history','[data-mb="hint-button"]','[data-mb="hint-text"]'],
 'potion-lab':['[data-formula]','[data-concept]'],
 'equation-balance':[]
};
function policy() {
 for(const selector of aux[context.id] || []) {
   const [sel,parent]=selector.split('@'); root.querySelectorAll(sel).forEach(el=>(parent?el.closest(parent):el)?.setAttribute('data-aux',''));
 }
 root.querySelectorAll('button').forEach(b=>{
   if (/무르기|^(힌트|해답 보기|판 직접 그리기)/.test(b.textContent.trim()) || b.matches('[data-undo]')) b.setAttribute('data-aux','');
 });
 // Original restart controls always lead back through the shared ready room.
 root.querySelectorAll('button').forEach(b=>{
   if (/새 게임 준비|같은 설정으로|새 함대로 다시|함대 다시 배치|다시 대결|새 코드|설정 바꾸기|새 퍼즐/.test(b.textContent)) b.setAttribute('data-return','');
 });
}
function configure() {
 const {id,mode,names}=context,duel=mode==='duel',isPractice=mode==='practice';
 root.dataset.mode=mode; document.body.dataset.mode=mode;
 if(['black-white','ultimate-ttt','dots-boxes','hidden-square'].includes(id)) set('mode',duel?'two':'ai');
 if(id==='function-blackbox') set('mode',duel?'duel':'solo');
 if(id==='code-breaker' || id==='battleship') {
   const radio=root.querySelector(`input[name="${prefixes[id]}-mode"][value="${duel?'duel':id==='battleship' && mode==='ai'?'ai':'solo'}"]`);
   radio.checked=true; radio.dispatchEvent(new Event('change',{bubbles:true}));
 }
 for(const [key,index] of [['name0',0],['name1',1],['nameX',0],['nameO',1],['nameA',0],['nameB',1]]) if($(key)) $(key).value=names[index];
 if(id==='cant-stop' || id==='graph-territory') {set('count',2);set('type0','human');set('type1',duel?'human':'normal');set('name0',names[0]);set('name1',names[1]);}
 for(const key of ['showOdds','helper','helper-toggle','preview','assist']) {
   const el=$(key); if(!el)continue;
   if(el.type==='checkbox')el.checked=isPractice;else el.value=isPractice?'1':'0';
   el.dispatchEvent(new Event('change',{bubbles:true}));
 }
 // Mode and account identity belong to the shared ready room, not to native settings.
 root.querySelectorAll('[data-screen="setup"] input,[data-screen="setup"] select').forEach(e=>{
   const key=e.getAttributeNames().filter(n=>n.startsWith('data-')).map(n=>e.getAttribute(n)).join(' ');
   if(/^(mode|name[0-3XOAB]|type[0-3]|count|showOdds|helper|helper-toggle|preview|assist)$/.test(key) || e.type==='radio') {
     (e.closest('label') || e).style.display='none';
     if(e.closest('[data-cs-slot],[data-gt-slot]')) e.closest('[data-cs-slot],[data-gt-slot]').style.display='none';
   }
 });
 // Keep the computer's difficulty visible while account identities stay fixed.
 if(['cant-stop','graph-territory'].includes(id)&&!duel) {
   const type=$('type1'),label=document.createElement('label');
   label.textContent='컴퓨터 수준';type.querySelector('[value="human"]')?.remove();
   type.style.display='';label.append(type);root.querySelector('[data-screen="setup"]').append(label);
 }
 const start=root.querySelector('[data-start],[data-bw="start"],[data-ut="start"],[data-db="start"],[data-cs="start"],[data-gt="start"],[data-hs="start"],[data-lo="start"],[data-bb="start"],[data-cb="start"],[data-xb="start"],[data-bs="start"],[data-mb="new-game"]');
 if(start) {start.dataset.launch='';start.style.display='none';}
 policy();
}
window.addEventListener('message',async event=>{
 if(event.origin!==location.origin || event.source!==parent)return;
 const data=event.data;
 if(data.type==='init') {
  context=data; module=await import(`./items/${data.id}/index.js`);
  document.body.dataset.kind=module.meta.type;
  for(const file of ['style.css',...(data.id==='dice-sim'||data.id==='event-sim'?['simulation-base.css']:[])]) {const l=document.createElement('link'); l.rel='stylesheet';l.href=`/games/items/${data.id}/${file}`;document.head.append(l);}
  const theme=document.createElement('link');theme.rel='stylesheet';theme.href='/games/theme.css';document.head.append(theme);
  root.innerHTML=module.render(); cleanup=module.mount(root,{backToCatalog:()=>send('leave'),goHome:()=>send('leave')});
  const rules=[...root.querySelectorAll('details[class$="rules"]')].map(e=>e.innerHTML).join('');
  configure(); send('loaded',{rules,settings:settings()});
 }
 if(data.type==='start' && !started) {
  started=true;document.body.dataset.phase='play';
  root.querySelector('[data-launch]')?.click();
  policy();send('started');
 }
 if(data.type==='dispose') {cleanup?.();}
});
root.addEventListener('change',()=>{if(!started)send('settings',{settings:settings()});});
root.addEventListener('input',()=>{if(!started)send('settings',{settings:settings()});});
root.addEventListener('click',event=>{
 const b=event.target.closest('button'); if(!b)return;
 if(b.hasAttribute('data-return') || b.matches('[data-nav]')) {event.preventDefault();event.stopImmediatePropagation();send('leave');}
 if(context?.mode!=='practice' && b.hasAttribute('data-aux')) {event.preventDefault();event.stopImmediatePropagation();}
},true);
root.addEventListener('arcade:finish',event=>{
 if(finished || !started)return;finished=true;send('finished',event.detail);
});
let lastHeight=0;
new ResizeObserver(()=>{
 const height=Math.ceil(document.body.scrollHeight);
 if(height!==lastHeight){lastHeight=height;send('height',{height});}
}).observe(root);
window.addEventListener('beforeunload',()=>cleanup?.());
send('ready');
