import test from 'node:test';
import assert from 'node:assert/strict';
import {avatarItems,avatarSlots,avatarMarkup,avatarItemMarkup} from '../public/avatar.js';

test('all equipment combinations keep SVG paint references local and unique across portraits and product cards',()=>{
  const combinations=Object.keys(avatarSlots).reduce((looks,slot)=>looks.flatMap(look=>avatarItems.filter(i=>i.slot===slot).map(item=>({...look,[slot]:item.id}))),[{}]);
  const ids=new Set();
  const inspect=markup=>{
    const local=new Set([...markup.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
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
