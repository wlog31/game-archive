import test from 'node:test';
import assert from 'node:assert/strict';
import {avatarItems,defaultAvatar,normalizeAvatar,avatarMarkup,avatarItemMarkup} from '../public/avatar.js';

test('each scholar has two complete hands with one thumb and four distinct fingers',()=>{
  for(const body of avatarItems.filter(i=>i.slot==='body')){
    const markup=avatarMarkup({...defaultAvatar,body:body.id});
    const hands=[...markup.matchAll(/<g class="scholar-hand"[\s\S]*?<\/g>/g)].map(m=>m[0]);
    assert.equal(hands.length,2,`${body.name}: two hands`);
    for(const hand of hands){
      assert.deepEqual([...hand.matchAll(/data-digit="([^"]+)"/g)].map(m=>m[1]).sort(),['index','little','middle','ring','thumb']);
      assert.equal([...hand.matchAll(/data-palm\b/g)].length,1);
      assert.doesNotMatch(hand,/NaN|Infinity|undefined/);
    }
    assert.equal([...markup.matchAll(/class="scholar-eye-open"/g)].length,2);
    assert.equal([...markup.matchAll(/class="scholar-eye-closed"/g)].length,2);
  }
});

test('every character and accessory keep SVG paint references local and unique across portraits and product cards',()=>{
  const combinations=avatarItems.filter(i=>i.slot==='body').flatMap(body=>avatarItems.map(item=>({...defaultAvatar,body:body.id,[item.slot]:item.id})));
  combinations.push({...defaultAvatar,body:'body-ink',hat:'hat-party',face:'face-monocle',tool:'tool-sextant',pen:'pen-quill',invention:'invention-orrery'});
  const ids=new Set();
  const inspect=markup=>{
    const declarations=[...markup.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
    const local=new Set(declarations);
    assert.equal(local.size,declarations.length,'duplicate fragment IDs within one artwork');
    assert.ok(local.size);
    for(const id of local){assert.ok(!ids.has(id),`duplicate paint ID ${id}`);ids.add(id);}
    for(const [,id] of markup.matchAll(/url\(#([^)]+)\)/g))assert.ok(local.has(id),`unresolved paint ${id}`);
    assert.doesNotMatch(markup,/undefined|NaN|<script|<foreignObject|\son\w+=/);
  };
  for(const look of combinations)inspect(avatarMarkup(look));
  for(const item of avatarItems)inspect(avatarItemMarkup(item));
});

test('legacy item IDs render safely and invalid saved equipment falls back without injecting markup',()=>{
  const legacy={body:'body-peach',hat:'hat-party',face:'face-star',background:'background-gold'};
  assert.match(avatarMarkup(legacy),/viewBox="0 0 320 320"/);
  assert.doesNotThrow(()=>avatarMarkup({body:'missing',hat:'<script>',face:null}));
  const markup=avatarMarkup({background:'<script>alert(1)</script>'},'" onmouseover="alert(1)');
  assert.doesNotMatch(markup,/<script|class="[^"]*"\s+onmouseover=/);
});

test('six individually named scholars are balanced between men and women and old equipment gains empty accessory slots',()=>{
  const bodies=avatarItems.filter(i=>i.slot==='body');
  assert.equal(bodies.length,6);
  assert.equal(bodies.filter(i=>i.gender==='male').length,3);
  assert.equal(bodies.filter(i=>i.gender==='female').length,3);
  assert.ok(bodies.some(i=>i.gender==='male'&&i.price===0));
  assert.ok(bodies.some(i=>i.gender==='female'&&i.price===0));
  const look=normalizeAvatar({body:'body-peach',hat:'hat-cap',face:'face-star',background:'background-gold'});
  assert.equal(look.body,'body-peach');assert.equal(look.hat,'hat-cap');
  assert.equal(look.tool,'tool-none');assert.equal(look.pen,'pen-none');assert.equal(look.invention,'invention-none');
});
