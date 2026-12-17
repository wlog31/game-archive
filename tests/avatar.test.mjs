import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {avatarItems,defaultAvatar,normalizeAvatar,avatarMarkup,avatarItemMarkup} from '../public/avatar.js';
import {itemBounds} from '../public/avatar-renders.js';

const images=markup=>[...markup.matchAll(/href="\/avatars\/([^"?]+)\?v=[0-9a-f]{10}"/g)].map(m=>m[1]);

test('every look is stacked from 3D renders that exist on disk, in body, head, glasses, arm order',()=>{
  const bodies=avatarItems.filter(i=>i.slot==='body'),hats=avatarItems.filter(i=>i.slot==='hat'),faces=avatarItems.filter(i=>i.slot==='face');
  for(const body of bodies)for(const hat of hats)for(const face of faces){
    const markup=avatarMarkup({...defaultAvatar,body:body.id,hat:hat.id,face:face.id}),files=images(markup);
    for(const file of files)assert.ok(existsSync(new URL(`../public/avatars/${file}`,import.meta.url)),`missing render ${file}`);
    const layers=[...markup.matchAll(/data-layer="(\w+)"/g)].map(m=>m[1]);
    assert.equal(layers.length,files.length);
    assert.deepEqual(layers,['body','head',...(body.id==='body-umber'?[]:['blink']),...(face.id==='face-none'?[]:['glasses']),...(body.id==='body-ink'?[]:['arm'])]);
  }
});

test('every paid wearable, tool and invention has a measured 3D product render',()=>{
  for(const item of avatarItems.filter(i=>i.price&&!['body','background'].includes(i.slot))){
    const [x,y,width,height]=itemBounds[item.id];
    assert.ok(x>0&&y>0&&width>.1&&height>.1&&x+width<1&&y+height<1,`${item.name} is cropped`);
    assert.deepEqual(images(avatarItemMarkup(item)),[`items/${item.id}.webp`]);
    assert.ok(existsSync(new URL(`../public/avatars/items/${item.id}.webp`,import.meta.url)));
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
