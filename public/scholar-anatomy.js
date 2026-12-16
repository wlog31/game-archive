import {sculptedHand} from './scholar-hands.js';
// Portrait anatomy is drawn at the same anchors as the interchangeable glasses.
const stroke=(d,c,o=.5,w=.8)=>`<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const profiles={
  'body-mint':{eyes:[[141,127,8,2.2],[180,126,7.6,2.5]],gaze:[-1.1,.8],brows:['M132 119q9-4 18-1','M172 113q9-4 17 2'],brow:'#c9c8bd',width:3.2,nose:151,expression:'thoughtful',age:true},
  'body-peach':{eyes:[[142,131,8,2.9],[181,130.5,7.8,2.8]],gaze:[0,0],brows:['M132 117q9-6 19-1','M172 116q9-5 18-1'],brow:'#3c2a26',width:2.2,nose:151,expression:'warm',lip:'#885449'},
  'body-lilac':{eyes:[[141,129,8.2,3.5],[180,128,7.8,3.4]],gaze:[2,-1.4],brows:['M132 116q9-4 18-1','M172 113q9-4 17 0'],brow:'#343039',width:1.7,nose:150,expression:'searching',lip:'#b47c75'},
  'body-sky':{eyes:[[141,130,7.8,3.6],[181,129,7.6,4]],gaze:[2,.6],brows:['M132 120q9-2 17 1','M173 110q8-5 16 0'],brow:'#79432f',width:2.1,nose:151,expression:'excited',lip:'#a57459'},
  'body-umber':{eyes:[[140,130,8.5,1.9],[182,129,8.2,1.9]],gaze:[0,0],brows:['M130 116q10-6 19-1','M173 114q10-5 18 0'],brow:'#45342a',width:3,nose:153,expression:'joyful',age:true},
  'body-ink':{eyes:[[142,130,7.9,2.5],[180,128.5,7.5,2.9]],gaze:[-1.7,0],brows:['M134 121q8-3 16-2','M172 111q8-4 16-1'],brow:'#3b3032',width:1.9,nose:150,expression:'confident',lip:'#a37168'},
};

export const portraitStances={
  'body-mint':{figure:'translate(-3 2)',head:'rotate(-3 160 196)'},
  'body-peach':{figure:'rotate(-2 160 260)',head:'rotate(4 160 196)'},
  'body-lilac':{figure:'rotate(2 160 260)',head:'rotate(-6 160 196)'},
  'body-sky':{figure:'rotate(-3 160 270)',head:'rotate(7 160 196)'},
  'body-umber':{figure:'rotate(2 160 270)',head:'rotate(-4 160 196)'},
  'body-ink':{figure:'rotate(-2 160 260)',head:'rotate(3 160 196)'},
};

export function portraitEars(key,id,p){
  const broad=key==='body-umber',left=broad?115:121,right=broad?205:198;
  return `<g fill="url(#${id}-skin)" stroke="${p.shadow}" stroke-opacity=".45" stroke-width=".7"><path d="M${left+3} 128c-11-7-13 4-8 16 2 7 6 12 11 8Z"/><path d="M${right-2} 127c10-7 13 4 8 16-2 7-5 12-10 9Z"/></g>${stroke(`M${left-2} 133q-5-3-2 7l4 4M${right+2} 133q5-3 2 7l-4 4`,p.shadow,.45,.8)}`;
}

function eye([x,y,rx,ry],i,id,p,key){
  const f=profiles[key],[gx,gy]=f.gaze,ix=x+.2+gx,iy=y-.4+gy;
  const shape=`M${x-rx} ${y}C${x-rx*.5} ${y-ry*1.7} ${x+rx*.45} ${y-ry*1.65} ${x+rx} ${y-.2}C${x+rx*.4} ${y+ry} ${x-rx*.45} ${y+ry*1.1} ${x-rx} ${y}Z`;
  return `<defs><clipPath id="${id}-eye-${i}"><path d="${shape}"/></clipPath></defs>
    <g class="scholar-eye-open" style="transform-origin:${x}px ${y}px"><path d="${shape}" fill="url(#${id}-sclera)"/>
    <g clip-path="url(#${id}-eye-${i})"><ellipse cx="${ix}" cy="${iy}" rx="2.8" ry="3.2" fill="url(#${id}-iris)"/><ellipse cx="${ix}" cy="${iy}" rx="1.15" ry="2" fill="#272b28"/><circle cx="${ix-.85}" cy="${iy-1.1}" r=".65" fill="#fff3dc"/></g>
    ${stroke(`M${x-rx} ${y}C${x-rx*.5} ${y-ry*1.7} ${x+rx*.45} ${y-ry*1.65} ${x+rx} ${y-.2}`,key==='body-mint'?'#6d5949':'#49382e',.8,.85)}
    ${stroke(`M${x-rx+1.3} ${y+1.2}q${rx-1} ${ry+1.1} ${rx*2-2.6} -.7`,p.shadow,.37,.55)}
    ${stroke(`M${x-rx+1} ${y-5}q${rx} -4 ${rx*2-2} -.5`,p.shadow,.3,.65)}
    <circle cx="${x-rx+.6}" cy="${y+.1}" r=".7" fill="${p.skin}"/></g><g class="scholar-eye-closed">${stroke(`M${x-rx} ${y}q${rx} 2 ${rx*2} -.2`,p.shadow,.85,.85)}</g>`;
}

function facialHair(key,id){
  if(key==='body-mint')return `<path d="M125 154c3 8 6 10 12 13 7 4 13 3 22 4 10-1 17 0 25-5 6-3 11-8 13-14-2 22-9 41-20 52-6 6-12 10-19 12-11-5-21-14-26-26-5-11-8-23-7-36Z" fill="url(#${id}-hair)"/>
    ${stroke('M132 173q4 21 19 35m-12-34q7 25 17 33m10-34q0 21-6 36m15-38q-4 23-12 33m20-34q-4 17-13 29','#fff3dc',.46,.8)}
    <path d="M134 158c7-7 16-9 25-6 10-5 21-1 29 5-4 6-9 8-15 5l-14-5-13 6c-5 2-9 1-12-5Z" fill="#e9e2d3"/>
    ${stroke('M137 157q10-4 18-3m9 0q9-3 19 2','#fff4df',.5,.6)}${stroke('M149 168q10 3 20-1','#776d63',.65,.7)}`;
  if(key==='body-umber')return `<path d="M128 160c9-8 18-10 32-5 14-6 25-3 34 4-4 9-15 12-34 6-17 8-28 4-32-5Z" fill="url(#${id}-hair)"/>${stroke('M133 160q11 3 23-1m9 0q10 4 23-1','#b29a79',.43,.7)}`;
  return '';
}

function expressionMouth(f,p){
  if(f.expression==='thoughtful')return '';
  if(f.expression==='warm')return `<path d="M145 163q15 8 31-1-5 14-16 14-10 0-15-13Z" fill="#653c35"/><path d="M148 165q13 5 25-1l-2 4q-12 4-21 0Z" fill="#eee0c8"/>${stroke('M149 174q11 7 23-2',f.lip,.8,1.2)}${stroke('M140 157q-3 4-1 8m42-10q3 4 1 8',p.shadow,.34,.7)}`;
  if(f.expression==='excited')return `<path d="M145 164q14 5 29-5-1 15-13 17-10 2-16-12Z" fill="#724633"/><path d="M148 165q13 3 23-3l-1 4q-10 6-20 2Z" fill="#f0dfc2"/>${stroke('M153 176q11 3 20-6',p.light,.38,.7)}`;
  if(f.expression==='joyful')return `<path d="M145 169q16 6 32-2-4 15-16 16-11 0-16-14Z" fill="#664237"/><path d="M149 172q13 3 24-2l-2 4q-11 4-20 0Z" fill="#edddbe"/>${stroke('M149 183q12 4 23-2',p.shadow,.4,.7)}`;
  if(f.expression==='confident')return `<path d="M146 166q8-2 14 0 7 0 14-6-6 10-16 10-7-1-12-4Z" fill="${f.lip}" opacity=".8"/>${stroke('M146 166q14 5 28-6',p.shadow,.8,.9)}${stroke('M155 169q7 1 12-2',p.light,.4,.65)}`;
  return `<path d="M150 165q9-3 19 0-4 6-10 6-5 0-9-6Z" fill="${f.lip}" opacity=".72"/>${stroke('M151 165q9 2 17 0',p.shadow,.7,.8)}${stroke('M155 169h8',p.light,.4,.65)}`;
}

export function facialFeatures(key,id,p){
  const f=profiles[key],ny=f.nose;
  const brow=f.brows.map(d=>`${stroke(d,f.brow,.9,f.width)}${stroke(d,p.light,.18,.5)}`).join('');
  const nose=key==='body-umber'
    ? `<path d="M156 136c-1 5-7 10-6 14 1 6 15 8 20 2 2-4-5-10-6-16" fill="url(#${id}-nose-plane)"/>${stroke('M152 152q3 2 5 0m7 1q3 1 5-1',p.shadow,.7,.8)}`
    : `<path d="M158 130c1 7-1 13-3 17-2 4 1 7 5 7 5 0 8-3 6-6-3-5-4-11-4-18" fill="url(#${id}-nose-plane)"/>
      ${stroke(`M153 ${ny}q2 2 4 1m7 0q2 0 3-2`,p.shadow,.65,.7)}${stroke(`M157 ${ny+3}q3 1 6-.4`,p.light,.34,.65)}`;
  const mouth=expressionMouth(f,p);
  const age=f.age?stroke('M130 136q9 4 18 0m25-1q9 4 17-1m-60-6-5 2m5 2-6 3m66-7 5 2m-5 2 6 2M140 104q18-4 37-1m-33 5q13-3 27-1',p.shadow,.31,.65):'';
  const freckles=key==='body-sky'?[[131,145],[137,148],[143,145],[178,144],[185,147],[191,143]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".8" fill="#a56e4f" opacity=".7"/>`).join(''):'';
  const earrings=key==='body-peach'?`<circle cx="121" cy="156" r="2.7" fill="url(#${id}-metal)"/><circle cx="199" cy="155" r="2.7" fill="url(#${id}-metal)"/>`:key==='body-lilac'||key==='body-ink'?`<circle cx="198" cy="155" r="2" fill="url(#${id}-metal)"/>`:'';
  return `${f.eyes.map((e,i)=>eye(e,i,id,p,key)).join('')}${brow}${nose}${mouth}${age}${freckles}${facialHair(key,id)}${earrings}`;
}

// Fingers share one articulated drawing model; sleeves and props move with the wrist.
function sleeve(d,id,paper=false){return `<path d="${d}" fill="url(#${id}-${paper?'paper':'coat'})" stroke="${paper?'#a18b72':'#33463f'}" stroke-opacity=".65" stroke-width=".9"/><path d="${d}" fill="url(#${id}-linen)"/>`;}
function restingHands(key,id,p){
  if(key==='body-mint')return sculptedHand(id,p,'grip','translate(75 285) scale(.82)');
  if(key==='body-peach')return sculptedHand(id,p,'grip','translate(226 285) scale(-.8 .8)');
  if(key==='body-lilac')return `<path d="m96 283 19 8-8 18-19-8Z" fill="#243a54" stroke="#b09c72" stroke-width=".8"/>${sculptedHand(id,p,'relaxed','translate(119 289) rotate(110) scale(.7)')}`;
  if(key==='body-sky')return sculptedHand(id,p,'relaxed','translate(76 290) rotate(120) scale(.82)');
  if(key==='body-umber')return sculptedHand(id,p,'grip','translate(85 289) scale(.82)');
  return `<g transform="translate(0 -10)"><path d="M91 275q13-9 26-2l56 24-7 18-65-22Z" fill="url(#${id}-paper)" stroke="#a18b72" stroke-width=".8"/><path d="M231 275q-13-8-25-1l-57 27 8 18 66-28Z" fill="url(#${id}-paper)" stroke="#a18b72" stroke-width=".8"/>
    ${sculptedHand(id,p,'relaxed','translate(181 301) rotate(90) scale(.66)')}
    ${sculptedHand(id,p,'relaxed','translate(145 307) rotate(-90) scale(.66)')}
    ${stroke('M97 280q9 2 14 8m110-6q-7 1-12 7','#fff0d0',.4,.8)}</g>`;
}
function signatureGesture(key,id,p){
  if(key==='body-mint')return `${sleeve('M240 240q17 21 10 45-5 15-17 10l-40-66 21-15Z',id,true)}<path d="m190 208 17-6 16 24-17 8Z" fill="url(#${id}-paper)" stroke="#9f8c6d" stroke-width=".8"/>
    ${sculptedHand(id,p,'beard','translate(192 198) rotate(-12) scale(.88)')}${stroke('M227 249q14 20 13 31m-37-56 9-4','#9b886b',.45,.9)}`;
  if(key==='body-peach')return `${sleeve('M64 248q-12 13-12 31 4 14 17 8l28-40-17-15Z',id)}<path d="m71 238 17 6-7 17-18-7Z" fill="#a95659" stroke="#b87973" stroke-width=".8"/>
    ${sculptedHand(id,p,'open','translate(78 230) rotate(-12) scale(.92)')}${stroke('M58 271q5-1 10-7','#d88f8c',.35,1)}`;
  if(key==='body-lilac')return `${sleeve('M229 225q13 4 18 20l13-35 13 9q-3 25-20 44-9 10-17-2l-20-23Z',id)}<path d="m243 201 17-4 12 19-19 8Z" fill="#203750" stroke="#b09c72" stroke-width=".8"/>
    ${sculptedHand(id,p,'point','translate(253 188) rotate(-10) scale(.85)')}${stroke('M258 230q-4 12-10 20','#b4c3c9',.32,.8)}`;
  if(key==='body-sky')return `${sleeve('M239 251q10 10 19 4l-17-24 17-11q24 24 16 42-9 19-30 12l-15-9Z',id,true)}<path d="m235 231 18-10 13 18-20 12Z" fill="url(#${id}-paper)" stroke="#a18c6d" stroke-width=".8"/>
    <g transform="translate(244 214)"><path d="${Array.from({length:48},(_,i)=>{const angle=i*Math.PI/24,r=i%4<2?14:11;return `${i?'L':'M'}${Math.cos(angle)*r} ${Math.sin(angle)*r}`;}).join('')}Z" fill="url(#${id}-gold)" stroke="#e6cf9e" stroke-width=".7"/><circle r="7.5" fill="#3c4f45" stroke="#a98a50"/><circle r="3" fill="url(#${id}-metal)"/>${stroke('M-5-8q6-4 11 1','#fff0bd',.7,.8)}</g>
    ${sculptedHand(id,p,'pinch','translate(245 233) scale(.7)')}${stroke('M262 248q4 10-3 15','#a38a64',.4,.8)}`;
  if(key==='body-umber')return `${sleeve('M246 235q28 5 35 35 3 12-9 20l-33 12-10-18 29-12-27-23Z',id)}<path d="m229 277 18 6-5 20-18-7Z" fill="#345548" stroke="#87967c" stroke-width=".8"/>
    ${sculptedHand(id,p,'relaxed','translate(218 287) rotate(-100) scale(.7)')}${stroke('M270 268q4 8-4 13','#aab59b',.3,.8)}`;
  return '';
}
const armPivots={'body-mint':'236px 275px','body-peach':'63px 278px','body-lilac':'249px 253px','body-sky':'261px 260px','body-umber':'270px 275px'};
export function portraitHands(key,id,p){
  const raw=restingHands(key,id,p),resting=key==='body-ink'?`<g class="scholar-motion scholar-folded">${raw}</g>`:raw,gesture=signatureGesture(key,id,p);
  return `${resting}<g class="scholar-motion scholar-gesture" style="transform-origin:${armPivots[key]||'160px 295px'}">${gesture}</g>`;
}
