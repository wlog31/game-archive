import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8');
const linear=hex=>`vec3(${[0,2,4].map(i=>{const v=parseInt(hex.slice(i,i+2),16)/255;return (v<=.04045?v/12.92:((v+.055)/1.055)**2.4).toFixed(5);}).join(',')})`;
const section=(text,name)=>text.split(`//${name}-BEGIN`)[1].split(`//${name}-END`)[0];
const assemble=(defines,scene,materials,finish)=>`#version 300 es\n${Object.entries(defines).map(([k,v])=>`#define ${k} ${v}`).join('\n')}\n${read('tracer.glsl').replace('//SCENE',()=>scene).replace('//MATERIALS',()=>materials).replace('//FINISH',()=>finish)}`.replace(/HEX\(([0-9a-f]{6})\)/g,(_,hex)=>linear(hex));
export function scholarSource({body,hat=0,face=0,layer}){
  const extras=read('wearables.glsl'),materials=read('materials.glsl');
  return assemble({BODY:body,HAT:hat,FACE:face,ITEM:0,LAYER:layer},read('scholars.glsl').replace('//HATS',()=>section(extras,'HATS')).replace('//GLASSES',()=>section(extras,'GLASSES')),`${section(extras,'SURFACE')}\n${materials.split('//FINISH-BEGIN')[0]}`,`${section(extras,'LENS')}\n${section(materials,'FINISH')}`);
}
export function itemSource({item=0,hat=0,face=0}){
  const extras=read('wearables.glsl'),scholars=read('scholars.glsl'),materials=read('materials.glsl');
  const hair=scholars.slice(scholars.indexOf('// Hair cap:'),scholars.indexOf('float curl('));
  const scene=read('items.glsl').replace('//HAIR',()=>hair).replace('//HATS',()=>hat?section(extras,'HATS'):'#define M_WIG 20.').replace('//GLASSES',()=>section(extras,'GLASSES'));
  // Products use the shared materials without a scholar's face.
  const common=`${section(extras,'SURFACE')}
Surface surface(vec3 p,vec3 h){float m=h.y;Surface s=Surface(vec3(.8),.6,0.,.035,0.,0.);
  if(m==7.)s=Surface(HEX(efbe62),.26,1.,1.,0.,0.);else if(m==8.)s=Surface(HEX(f6e9cb),.85,0.,.02,0.,0.);else if(m==15.)s=Surface(HEX(a1602f),.50,0.,.045,0.,0.);
  else extraSurface(m,p,s);return s;}
vec3 bump(vec3 p,vec3 h,vec3 n){return h.y==15.?normalize(n+.14*(vec3(noise(p*30.),noise(p*30.+7.),noise(p*30.+13.))-.5)):n;}`;
  return assemble({BODY:9,HAT:hat,FACE:face,LAYER:9,ITEM:item},scene,common,'vec4 finish(vec3 p,vec3 h,vec3 rd){return h.y==30.?vec4(vec3(.16),.16):vec4(shade(p,h,rd),1);}');
}
