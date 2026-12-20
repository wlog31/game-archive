import test from 'node:test';
import assert from 'node:assert/strict';
import {mount} from '../public/games/items/codenames/index.js';

// Drive public UI events with a small host: no form submission, FormData or iframe permission is available.
test('clues advance by button and Enter, preserve drafts when hidden, and complete all five rounds',()=>{
 const listeners={},windowEvents=new EventTarget(),documentEvents=new EventTarget(),oldWindow=globalThis.window,oldDocument=globalThis.document;
 globalThis.window=windowEvents;globalThis.document=documentEvents;
 const input={value:''},error={textContent:''},table={innerHTML:'',querySelector:s=>s==='[name="phrase"]'?input:error},setup={hidden:false},play={hidden:true};
 let reports=0;
 const root={querySelector:s=>s==='[data-cn="table"]'?table:s==='[data-screen="setup"]'?setup:play,addEventListener:(name,fn)=>listeners[name]=fn,removeEventListener:name=>delete listeners[name],dispatchEvent:()=>{reports++;}};
 const click=(action,start=false,index=null)=>listeners.click({target:{closest:()=>({disabled:false,dataset:{cnAction:action,cnCard:String(index)},hasAttribute:name=>name==='data-start'?start:name==='data-cn-card'&&index!==null})}});
 const type=text=>{input.value=text;listeners.input({target:{value:text,matches:()=>true}});};
 const enter=()=>listeners.keydown({key:'Enter',isComposing:false,target:{matches:()=>true},preventDefault(){}});
 const dispose=mount(root);
 try{
  click(null,true);assert.equal(setup.hidden,true);assert.equal(play.hidden,false);
  click('enter');assert.ok(!table.innerHTML.includes('<form'));assert.equal((table.innerHTML.match(/<div class="res-word/g)||[]).length,12);
  type('느릿느릿 어렴풋한 울림');click('hide');assert.ok(!table.innerHTML.includes('우리 목표'));
  click('enter');assert.ok(table.innerHTML.includes('value="느릿느릿 어렴풋한 울림"'));
  type('');click('clue');assert.ok(error.textContent.length>0);assert.ok(table.innerHTML.includes('해 팀 ·'));
  for(let round=1;round<=5;round++){
   if(round>1)click('enter');type('느릿느릿 어렴풋한 울림');click('clue');assert.ok(table.innerHTML.includes('달 팀 설명자'));
   assert.ok(!table.innerHTML.includes('우리 목표'));click('enter');type('쓸쓸한 흐느낌');enter();assert.ok(table.innerHTML.includes('해 팀 추리 팀원'));
   click('enter');for(const index of [0,1,2])click(null,false,index);click('guess');assert.ok(table.innerHTML.includes('달 팀 추리 팀원'));
   click('enter');for(const index of [0,1,2])click(null,false,index);click('guess');assert.ok(table.innerHTML.includes('이번 라운드 결과')||table.innerHTML.includes('승리')||table.innerHTML.includes('무승부'));
   if(round<5)click('next');
  }
  assert.equal(reports,1);assert.ok(table.innerHTML.includes('다시 준비하기'));
 }finally{dispose();globalThis.window=oldWindow;globalThis.document=oldDocument;}
 assert.equal(Object.keys(listeners).length,0);
});
