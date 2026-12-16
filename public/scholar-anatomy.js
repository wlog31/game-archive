// Portrait anatomy is drawn at the same anchors as the interchangeable glasses.
const stroke=(d,c,o=.5,w=.8)=>`<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const profiles={
  'body-mint':{eyes:[[141,127,8,2.8],[180,126,7.6,2.8]],brows:['M132 117q9-5 18-1','M172 116q9-4 17 0'],brow:'#c9c8bd',width:3.2,nose:151,mouth:169,age:true},
  'body-peach':{eyes:[[142,131,8,3.6],[181,130.5,7.8,3.5]],brows:['M132 119q9-6 19-1','M172 118q9-5 18-1'],brow:'#3c2a26',width:2.2,nose:151,mouth:166,smile:2.2,lip:'#885449'},
  'body-lilac':{eyes:[[141,129,8.2,2.7],[180,128,7.8,2.6]],brows:['M132 119q9-3 18-1','M172 117q9-3 17 0'],brow:'#343039',width:1.7,nose:150,mouth:165,smile:.7,lip:'#b47c75'},
  'body-sky':{eyes:[[141,130,7.8,3.2],[181,129,7.6,3.1]],brows:['M132 119q9-2 17 1','M173 117q8-4 16 0'],brow:'#79432f',width:2.1,nose:151,mouth:165,smile:2.5,lip:'#a57459'},
  'body-umber':{eyes:[[140,130,8.5,2.7],[182,129,8.2,2.7]],brows:['M130 119q10-5 19-1','M173 117q10-4 18 0'],brow:'#45342a',width:3,nose:153,mouth:176,age:true},
  'body-ink':{eyes:[[142,130,7.9,3],[180,128.5,7.5,2.9]],brows:['M134 119q8-4 16-3','M172 117q8-4 16-3'],brow:'#3b3032',width:1.9,nose:150,mouth:165,smile:.5,lip:'#a37168'},
};

export function portraitEars(key,id,p){
  const broad=key==='body-umber',left=broad?115:121,right=broad?205:198;
  return `<g fill="url(#${id}-skin)" stroke="${p.shadow}" stroke-opacity=".45" stroke-width=".7"><path d="M${left+3} 128c-11-7-13 4-8 16 2 7 6 12 11 8Z"/><path d="M${right-2} 127c10-7 13 4 8 16-2 7-5 12-10 9Z"/></g>${stroke(`M${left-2} 133q-5-3-2 7l4 4M${right+2} 133q5-3 2 7l-4 4`,p.shadow,.45,.8)}`;
}

function eye([x,y,rx,ry],i,id,p,key){
  const shape=`M${x-rx} ${y}C${x-rx*.5} ${y-ry*1.7} ${x+rx*.45} ${y-ry*1.65} ${x+rx} ${y-.2}C${x+rx*.4} ${y+ry} ${x-rx*.45} ${y+ry*1.1} ${x-rx} ${y}Z`;
  return `<defs><clipPath id="${id}-eye-${i}"><path d="${shape}"/></clipPath></defs>
    <path d="${shape}" fill="url(#${id}-sclera)"/>
    <g clip-path="url(#${id}-eye-${i})"><ellipse cx="${x+.2}" cy="${y-.4}" rx="2.8" ry="3.2" fill="url(#${id}-iris)"/><ellipse cx="${x+.2}" cy="${y-.4}" rx="1.15" ry="2" fill="#272b28"/><circle cx="${x-.65}" cy="${y-1.5}" r=".65" fill="#fff3dc"/></g>
    ${stroke(`M${x-rx} ${y}C${x-rx*.5} ${y-ry*1.7} ${x+rx*.45} ${y-ry*1.65} ${x+rx} ${y-.2}`,key==='body-mint'?'#6d5949':'#49382e',.8,.85)}
    ${stroke(`M${x-rx+1.3} ${y+1.2}q${rx-1} ${ry+1.1} ${rx*2-2.6} -.7`,p.shadow,.37,.55)}
    ${stroke(`M${x-rx+1} ${y-5}q${rx} -4 ${rx*2-2} -.5`,p.shadow,.3,.65)}
    <circle cx="${x-rx+.6}" cy="${y+.1}" r=".7" fill="${p.skin}"/>`;
}

function facialHair(key,id){
  if(key==='body-mint')return `<path d="M125 154c3 8 6 10 12 13 7 4 13 3 22 4 10-1 17 0 25-5 6-3 11-8 13-14-2 22-9 41-20 52-6 6-12 10-19 12-11-5-21-14-26-26-5-11-8-23-7-36Z" fill="url(#${id}-hair)"/>
    ${stroke('M132 173q4 21 19 35m-12-34q7 25 17 33m10-34q0 21-6 36m15-38q-4 23-12 33m20-34q-4 17-13 29','#fff3dc',.46,.8)}
    <path d="M134 158c7-7 16-9 25-6 10-5 21-1 29 5-4 6-9 8-15 5l-14-5-13 6c-5 2-9 1-12-5Z" fill="#e9e2d3"/>
    ${stroke('M137 157q10-4 18-3m9 0q9-3 19 2','#fff4df',.5,.6)}${stroke('M149 168q10 3 20-1','#776d63',.65,.7)}`;
  if(key==='body-umber')return `<path d="M128 163c9-10 18-13 32-8 14-6 25-3 34 7-4 9-15 13-34 3-17 11-28 7-32-2Z" fill="url(#${id}-hair)"/>${stroke('M133 162q11 4 23-3m9 0q10 5 23 1','#b29a79',.43,.7)}${stroke('M149 176q12 4 23-1','#654b3c',.7,.8)}`;
  return '';
}

export function facialFeatures(key,id,p){
  const f=profiles[key],ny=f.nose,my=f.mouth,smile=f.smile||0;
  const brow=f.brows.map(d=>`${stroke(d,f.brow,.9,f.width)}${stroke(d,p.light,.18,.5)}`).join('');
  const nose=key==='body-umber'
    ? `<path d="M156 136c-1 5-7 10-6 14 1 6 15 8 20 2 2-4-5-10-6-16" fill="url(#${id}-nose-plane)"/>${stroke('M152 152q3 2 5 0m7 1q3 1 5-1',p.shadow,.7,.8)}`
    : `<path d="M158 130c1 7-1 13-3 17-2 4 1 7 5 7 5 0 8-3 6-6-3-5-4-11-4-18" fill="url(#${id}-nose-plane)"/>
      ${stroke(`M153 ${ny}q2 2 4 1m7 0q2 0 3-2`,p.shadow,.65,.7)}${stroke(`M157 ${ny+3}q3 1 6-.4`,p.light,.34,.65)}`;
  const mouth=f.lip?`<ellipse cx="160" cy="${my+5}" rx="12" ry="4" fill="url(#${id}-occlusion)" opacity=".18"/>
    <path d="M146 ${my}q6-1 10-2l4 1 4-1q6 1 11-1-5 5-14 6-9 1-15-3Z" fill="${f.lip}" opacity=".7"/>
    ${stroke(`M146 ${my}q14 ${4+smile} 29-3`,p.shadow,.82,.85)}${stroke(`M153 ${my+3}q7 2 14-1`,p.light,.45,.65)}
    ${stroke(`M145 ${my-1}q-1 2 0 3m31-6q1 2 0 3`,p.shadow,.35,.6)}`:'';
  const age=f.age?stroke('M130 136q9 4 18 0m25-1q9 4 17-1m-60-6-5 2m5 2-6 3m66-7 5 2m-5 2 6 2M140 104q18-4 37-1m-33 5q13-3 27-1',p.shadow,.31,.65):'';
  const freckles=key==='body-sky'?[[131,145],[137,148],[143,145],[178,144],[185,147],[191,143]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".8" fill="#a56e4f" opacity=".7"/>`).join(''):'';
  const earrings=key==='body-peach'?`<circle cx="121" cy="156" r="2.7" fill="url(#${id}-metal)"/><circle cx="199" cy="155" r="2.7" fill="url(#${id}-metal)"/>`:key==='body-lilac'||key==='body-ink'?`<circle cx="198" cy="155" r="2" fill="url(#${id}-metal)"/>`:'';
  return `${f.eyes.map((e,i)=>eye(e,i,id,p,key)).join('')}${brow}${nose}${mouth}${age}${freckles}${facialHair(key,id)}${earrings}`;
}

// Silhouettes include thumb webbing and individually bent fingers; creases stay subtle.
function hand(id,p,outline,creases,nails=[]){return `<path d="${outline}" fill="url(#${id}-palm)" stroke="${p.shadow}" stroke-opacity=".65" stroke-width=".7" stroke-linejoin="round"/>${stroke(creases,p.shadow,.52,.65)}${nails.map(([x,y,a=0])=>`<ellipse cx="${x}" cy="${y}" rx="1.9" ry="1.05" transform="rotate(${a} ${x} ${y})" fill="${p.light}" opacity=".5"/>`).join('')}`;}

export function portraitHands(key,id,p){
  if(key==='body-mint')return hand(id,p,
    'M59 281c2-6 7-9 12-8l12 4 9 2c4 1 5 6 1 7l-13-2 11 4c5 1 5 6 1 7l-13-3 10 4c4 2 3 6-1 6l-13-3 8 3c3 2 2 5-1 5l-12-3c-7-2-12-7-13-14Z',
    'M67 281q2 4 10 5m-15 1q1 9 8 11m8-14 3-6m-4 14 2-4m-3 11 2-4',[[89,282,14],[89,291,18],[85,298,20]]);
  if(key==='body-peach')return hand(id,p,
    'M235 272c-4-4-9-3-13-1l-15 5c-4 1-4 5 0 6l12-2-13 6c-4 2-3 6 1 6l12-4-11 6c-3 2-2 6 2 5l12-5-7 5c-3 2-1 5 2 4l12-5c5-2 8-6 9-12l1-8Z',
    'M225 276q5 2 5 7m-11-3 4-2m-4 10 6-3m-3 9 5-4',[[208,278,-18],[208,288,-22],[211,296,-26]]);
  if(key==='body-lilac')return `<path d="m99 289 16 7-5 12-16-7Z" fill="#243a54" stroke="#b09c72" stroke-width=".8"/>${hand(id,p,
    'M101 291c0-7 3-13 8-17 3-3 7-5 11-3l12 7 10 5c4 2 3 6-1 5l-13-5 8 7c3 3 1 6-2 4l-12-7 6 8c2 3-1 5-3 3l-10-9-2 9Z',
    'M109 279q4 0 7 5l-2 5m4-11 8 5m-13 10-5-3m17-4 4 4',[[139,285,25],[133,291,35],[125,295,50]])}`;
  if(key==='body-sky')return `<g transform="translate(0 -8)">${hand(id,p,
    'M49 282c3 11 10 17 20 22l15 7c4 2 7-1 5-4l-10-6 14 6c4 2 6-2 3-4l-14-8 13 5c4 1 6-3 2-5l-20-11-6-8Z',
    'M65 286q1 8 11 11m3 4-7-3m10-3-6-4m9 15-7-3',[[86,308,28],[93,304,30],[95,297,26]])+
    hand(id,p,'M244 283c-5 10-10 16-20 20l-18 7c-4 2-3 6 1 6l13-4-12 7c-3 2-1 5 2 4l17-7-10 7c-3 2-1 5 2 4l18-8c8-4 13-10 17-20l4-13Z','M242 292q-5 7-13 10m-9 10 9-4m-2 8 7-4m-9 9 10-6',[[208,312,-20],[210,320,-25],[220,325,-25]])}</g>`;
  if(key==='body-umber')return hand(id,p,
    'M72 285c2-6 7-10 13-10l8 1c5 1 8 5 8 9l-2 15c0 5-4 8-8 7l-13-1c-4 0-6-4-4-6l12 1-12-4c-4-1-3-6 1-5l13 3-12-5c-4-2-3-6 1-5l11 4-4-5-4 2Z',
    'M90 280q4 5 3 11m-5 4 5-1m-7 7 5-1m-11-18 3-2',[[77,287,18],[76,295,14],[79,302,4]]);
  return `<g transform="translate(0 -10)"><path d="M91 275q13-9 26-2l56 24-7 18-65-22Z" fill="url(#${id}-paper)" stroke="#a18b72" stroke-width=".8"/><path d="M231 275q-13-8-25-1l-57 27 8 18 66-28Z" fill="url(#${id}-paper)" stroke="#a18b72" stroke-width=".8"/>
    ${hand(id,p,'M163 297c6-4 11-5 17-4l18 4c4 1 4 5 0 6l-14-1 13 4c4 1 3 5 0 5l-16-3 10 4c3 1 2 5-1 4l-17-4-8 2-10-5Z','M174 298q3 3 3 8m7-4 3-4m-6 10 3-3',[[195,300,8],[194,308,10],[187,314,20]])}
    ${hand(id,p,'M156 301c-6-2-11-1-17 1l-18 7c-4 2-2 6 1 5l14-4-12 6c-3 2-1 5 2 4l15-5-10 6c-3 2-1 5 2 4l18-7 12-2 2-10Z','M146 306q-2 4-1 8m-9-4-2-2m7 7-3-2',[[124,311,-18],[126,318,-20],[134,323,-25]])}
    ${stroke('M97 280q9 2 14 8m110-6q-7 1-12 7','#fff0d0',.4,.8)}</g>`;
}
