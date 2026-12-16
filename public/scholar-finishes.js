// Local SVG materials keep portraits sharp at both scoreboard and inspection sizes.
const path=(d,color,opacity=.5,width=1)=>`<path d="${d}" fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const ring=(x,y,r,id)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}-metal)" stroke="#735534" stroke-width=".6"/><path d="M${x-r*.4} ${y}h${r*.8}" stroke="#705c3d" stroke-width=".7"/>`;
export function materialDefinitions(id,p){return `
  <radialGradient id="${id}-skin-glow" cx=".28" cy=".23" r=".8"><stop stop-color="${p.light}" stop-opacity=".75"/><stop offset=".55" stop-color="${p.skin}" stop-opacity=".1"/><stop offset="1" stop-color="${p.shadow}" stop-opacity=".35"/></radialGradient>
  <radialGradient id="${id}-palm" cx=".3" cy=".2" r=".9"><stop stop-color="${p.light}"/><stop offset=".48" stop-color="${p.skin}"/><stop offset="1" stop-color="${p.shadow}"/></radialGradient>
  <linearGradient id="${id}-nose-plane"><stop stop-color="${p.light}" stop-opacity="0"/><stop offset=".35" stop-color="${p.light}" stop-opacity=".32"/><stop offset=".65" stop-color="${p.skin}" stop-opacity=".1"/><stop offset="1" stop-color="${p.shadow}" stop-opacity=".2"/></linearGradient>
  <radialGradient id="${id}-highlight" cx=".35" cy=".3"><stop stop-color="${p.light}" stop-opacity=".3"/><stop offset="1" stop-color="${p.light}" stop-opacity="0"/></radialGradient>
  <radialGradient id="${id}-occlusion"><stop stop-color="#352419" stop-opacity=".42"/><stop offset="1" stop-color="#352419" stop-opacity="0"/></radialGradient>
  <radialGradient id="${id}-iris" cx=".32" cy=".25"><stop stop-color="#9a9670"/><stop offset=".65" stop-color="#645a43"/><stop offset="1" stop-color="#302e2a"/></radialGradient>
  <linearGradient id="${id}-sclera" x2="0" y2="1"><stop stop-color="#b8ac97"/><stop offset=".45" stop-color="#f0e4cf"/><stop offset="1" stop-color="#c7bba6"/></linearGradient>
  <linearGradient id="${id}-fold" x2="1" y2=".4"><stop stop-color="#080e0f" stop-opacity="0"/><stop offset=".48" stop-color="#080e0f" stop-opacity=".35"/><stop offset=".65" stop-color="#fff1cf" stop-opacity=".13"/><stop offset="1" stop-color="#fff1cf" stop-opacity="0"/></linearGradient>
  <radialGradient id="${id}-metal" cx=".24" cy=".2" r=".85"><stop stop-color="#fff0c6"/><stop offset=".28" stop-color="#d4b679"/><stop offset=".62" stop-color="#a58750"/><stop offset=".84" stop-color="#e0c697"/><stop offset="1" stop-color="#705535"/></radialGradient>
  <linearGradient id="${id}-steel" x2="1" y2=".25"><stop stop-color="#51696b"/><stop offset=".23" stop-color="#dce4dd"/><stop offset=".47" stop-color="#8c9e9c"/><stop offset=".68" stop-color="#eff3e5"/><stop offset="1" stop-color="#536363"/></linearGradient>
  <linearGradient id="${id}-lacquer" x2="1"><stop stop-color="#122b2a"/><stop offset=".26" stop-color="#355553"/><stop offset=".36" stop-color="#748e81"/><stop offset=".48" stop-color="#244542"/><stop offset=".82" stop-color="#132b2c"/><stop offset="1" stop-color="#091b1f"/></linearGradient>
  <radialGradient id="${id}-dial" cx=".35" cy=".22"><stop stop-color="#78806a"/><stop offset=".6" stop-color="#475447"/><stop offset="1" stop-color="#253b34"/></radialGradient>
  ${[['sun','#ffefb1','#d3ae5c','#70522c'],['jade','#d5e2c3','#80988b','#354c46'],['copper','#efd0aa','#a77351','#53392d'],['blue','#dce8de','#759ca9','#2e4b61'],['ivory','#f5e6ca','#c2a57a','#75654b']].map(([name,light,mid,dark])=>`<radialGradient id="${id}-sphere-${name}" cx=".28" cy=".24" r=".8"><stop stop-color="${light}"/><stop offset=".4" stop-color="${mid}"/><stop offset=".78" stop-color="${dark}"/><stop offset="1" stop-color="#202b2a"/></radialGradient>`).join('')}
  <pattern id="${id}-grain" width="48" height="17" patternUnits="userSpaceOnUse"><path d="M-9 3Q10-1 28 4t33 1M-8 9q14-5 35 0t36-1M-7 14q19-6 30-1t38-1" fill="none" stroke="#e4c39a" stroke-opacity=".12" stroke-width=".7"/><path d="M0 7q10-3 19 0t27 1" fill="none" stroke="#251f19" stroke-opacity=".15" stroke-width=".6"/></pattern>
  <pattern id="${id}-knit" width="7" height="6" patternUnits="userSpaceOnUse"><path d="m0 1 3.5 3L7 1M0 4l3.5 3L7 4" fill="none" stroke="#ecdccf" stroke-opacity=".1" stroke-width=".7"/></pattern>
  <filter id="${id}-figure-shadow" x="-25%" y="-15%" width="155%" height="140%" color-interpolation-filters="sRGB"><feDropShadow dx="4" dy="6" stdDeviation="5" flood-color="#040b0a" flood-opacity=".48"/></filter>
  <filter id="${id}-head-shadow" x="-20%" y="-15%" width="150%" height="145%" color-interpolation-filters="sRGB"><feDropShadow dx="1.5" dy="3" stdDeviation="2" flood-color="#251b17" flood-opacity=".32"/></filter>
  <filter id="${id}-relief" x="-15%" y="-15%" width="140%" height="145%" color-interpolation-filters="sRGB"><feOffset in="SourceAlpha" dx="1.4" dy="2" result="edge"/><feFlood flood-color="#322b20" flood-opacity=".85"/><feComposite in2="edge" operator="in" result="thickness"/><feGaussianBlur in="edge" stdDeviation="1.8" result="ambient"/><feMerge><feMergeNode in="ambient"/><feMergeNode in="thickness"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="${id}-optical-shadow" x="-20%" y="-20%" width="150%" height="155%" color-interpolation-filters="sRGB"><feDropShadow dx=".7" dy="1.2" stdDeviation=".65" flood-color="#211b16" flood-opacity=".38"/></filter>
  <filter id="${id}-ground-blur" x="-40%" y="-100%" width="180%" height="300%"><feGaussianBlur stdDeviation="5"/></filter>`;}

export function faceVolume(head,id,p,key){
  const contour=head.match(/<path d="([^"]+)"/)?.[1];if(!contour)return '';
  return `<defs><clipPath id="${id}-face-cut"><path d="${contour}"/></clipPath></defs><g clip-path="url(#${id}-face-cut)">
    <ellipse cx="148" cy="117" rx="54" ry="76" fill="url(#${id}-skin-glow)" opacity=".55"/>
    <ellipse cx="143" cy="101" rx="29" ry="26" fill="url(#${id}-highlight)"/>
    <ellipse cx="135" cy="148" rx="18" ry="21" fill="url(#${id}-highlight)"/>
    <ellipse cx="190" cy="149" rx="19" ry="31" fill="url(#${id}-occlusion)" opacity=".3"/>
    <ellipse cx="140" cy="126" rx="18" ry="11" fill="url(#${id}-occlusion)" opacity=".24"/>
    <ellipse cx="181" cy="125" rx="18" ry="11" fill="url(#${id}-occlusion)" opacity=".3"/>
    <ellipse cx="161" cy="155" rx="10" ry="5" fill="url(#${id}-occlusion)" opacity=".24"/>
    <ellipse cx="157" cy="178" rx="15" ry="7" fill="url(#${id}-highlight)" opacity=".55"/>
    ${path('M128 147q1 10 6 17m57-18q-1 12-7 20',p.shadow,.16,.7)}
  </g>`;
}
export function garmentVolume(key,id,p){
  const contours={
    'body-mint':'M81 218 118 208l-20 112H37Zm114-12 51 23 29 91h-90Z',
    'body-peach':'M101 217 122 222l8 40-39-1-5 59H45Zm94 3 43 13 27 87h-36l6-56-37-5Z',
    'body-lilac':'M83 225 137 211l5 109H56Zm102-12 58 20 32 87h-88Z',
    'body-sky':'M104 263h109l9 57H97Z',
    'body-umber':'M61 226 119 221l12 99H26Zm143-5 57 15 34 84h-97Z',
    'body-ink':'M111 226 137 230l14 35-39 22-15-11Zm78 5 19-10 7 41-29 18-20-14Z',
  };
  return `<defs><clipPath id="${id}-garment-cut"><path d="${contours[key]}"/></clipPath></defs><g clip-path="url(#${id}-garment-cut)">
    <rect x="20" y="204" width="280" height="116" fill="url(#${id}-${key==='body-ink'?'knit':'linen'})"/>
    <path d="M87 221q-2 42-25 99h22q18-53 3-99m137-1q-11 47 11 100h18q-26-56-29-100" fill="url(#${id}-fold)"/>
    ${path('M84 243q-9 36-25 64m170-62 18 61',p.light||'#e2d4b4',.18,1)}
    ${key==='body-mint'?`${path('m99 229-12 64m15-51-9 54m118-68-11 63','#fff3d8',.43,.8)}${path('m104 232-4 61m112-60-10 68','#5e5849',.23,2)}`:''}
    ${key==='body-sky'?`<rect x="101" y="263" width="113" height="58" fill="url(#${id}-grain)"/>${path('M110 269h95m-93 6v43m90-43v43','#d2ae7d',.62,.8)}`:''}
  </g>`;
}
export function hairDetail(key,id,wig){
  if(wig)return '';
  // Outer curls are behind the head in portraitParts; keep these accents above the hairline.
  if(key==='body-peach')return path('M120 85q-4-14 8-16m11-7q-4-12 8-14m20-2q14-3 15 10m13 6q16-3 17 12','#c6a57e',.18,.9);
  if(key==='body-lilac')return `${path('M150 40q9-14 28-9m-26 14q15-16 31-8m-30 13q17-13 35-5m-53 45q19-9 31-22m13 8q9 9 13 25','#c2b69d',.3,.65)}${[0,1,2,3,4,5,6].map(i=>path(`m${109-i*.6} ${166+i*12}q9-4 12 3`,'#b8af98',.27,.7)).join('')}`;
  if(key==='body-sky')return path('m120 95 17-16m-9 19 19-19m-6 11 12-17m4 9 4-21m8 22 17-15m-13 27 21-11m-58 19 10-15','#ebc18a',.38,.8);
  if(key==='body-umber')return path('M124 91q6-16 22-19m-16 21q11-13 27-20m-16 15q13-14 24-17m4 3q18 5 23 14M136 161q8 4 16 0m18 0q9 4 17-1','#c4ac88',.28,.75);
  if(key==='body-ink')return path('M165 67q-3 24-36 38m27-36q-2 17-28 29m53-18q14 18 14 42m-10-31q10 22 6 52m-67-28q-5 18-4 34m81-30-1 45','#ccc3b0',.26,.7);
  return path('M107 105q-6 9 1 22m-1-13q-4 8 2 17m98-24q7 11-1 24','#fff1d7',.5,.85);
}
export function beardDetail(key,id){
  if(key!=='body-mint')return '';
  return `<path d="M137 169q4 16 17 33m-10-31q4 19 12 31m8-34q-2 22-5 35m12-35q-4 19-9 30m18-35q-5 19-13 29" fill="none" stroke="#fff2d9" stroke-opacity=".5" stroke-width=".75"/>${path('m131 164q-1 13 10 28m41-27q-2 17-12 29','#696f6d',.2,1.5)}`;
}

function richInvention(key,id){
  if(key==='invention-astrolabe')return `<circle cx="164" cy="175" r="92" fill="#705334"/><circle cx="160" cy="170" r="91" fill="url(#${id}-metal)" stroke="#f1dfaf" stroke-width="1.1"/><circle cx="160" cy="170" r="83" fill="none" stroke="#705536" stroke-width="1.2"/><circle cx="160" cy="170" r="79" fill="url(#${id}-dial)" stroke="#e3c587" stroke-width="1.8"/>
    ${[28,49,69].map(r=>`<circle cx="160" cy="171" r="${r}" fill="none" stroke="#24362f" stroke-opacity=".8" stroke-width="2"/><circle cx="160" cy="170" r="${r}" fill="none" stroke="#d6be85" stroke-width=".85"/>`).join('')}
    ${Array.from({length:72},(_,i)=>`<path d="M160 82v${i%6===0?9:i%3===0?6:3}" stroke="#755b35" stroke-width="${i%6?.7:1}" transform="rotate(${i*5} 160 170)"/>`).join('')}
    ${Array.from({length:12},(_,i)=>`<text x="160" y="108" text-anchor="middle" fill="#c6b383" font-size="6" font-family="Georgia,serif" transform="rotate(${i*30} 160 170)">${i*30}</text>`).join('')}
    ${path('M90 170h140m-70-70v140m-56-14 110-113','#cbb680',.6,.75)}<circle cx="150" cy="154" r="31" fill="none" stroke="#ddc99c" stroke-opacity=".6" stroke-width=".8"/>
    <path d="m89 214 139-81-9-12-136 84Z" fill="#342e20" opacity=".5"/><path d="m89 209 136-82-9-8-133 84Z" fill="url(#${id}-gold)" stroke="#f3dfaf" stroke-width=".8"/>${path('m93 204 122-74','#fff1c5',.65,.65)}${ring(160,170,7,id)}<circle cx="160" cy="63" r="13" fill="none" stroke="#70583a" stroke-width="9"/><circle cx="159" cy="62" r="13" fill="none" stroke="url(#${id}-gold)" stroke-width="6"/>${path('M78 139a88 88 0 0 1 125-49','#fff0c4',.6,1.1)}`;
  if(key==='invention-orrery')return `<path d="M83 256v13q77 32 154 0v-13Z" fill="url(#${id}-wood)" stroke="#94764d"/><ellipse cx="160" cy="256" rx="77" ry="17" fill="url(#${id}-wood)" stroke="#e0c08a" stroke-width="1.2"/><ellipse cx="160" cy="256" rx="70" ry="12" fill="url(#${id}-grain)"/>${path('M91 258q68 23 139 0','#dcc195',.45,1)}<ellipse cx="160" cy="248" rx="25" ry="7" fill="#352b1e"/><path d="M148 167h24v81q-12 7-24 0Z" fill="url(#${id}-gold)"/><ellipse cx="160" cy="248" rx="15" ry="4" fill="url(#${id}-metal)"/>
    ${[44,71,102].map((r,i)=>`<ellipse cx="161" cy="159" rx="${r}" ry="${r*.38}" fill="none" stroke="#2b3028" stroke-width="3" transform="rotate(${i*28-28} 160 157)"/><ellipse cx="160" cy="157" rx="${r}" ry="${r*.38}" fill="none" stroke="url(#${id}-gold)" stroke-width="1.8" transform="rotate(${i*28-28} 160 157)"/>`).join('')}
    <path d="M160 104v81m-85-31 165 7" stroke="url(#${id}-gold)" stroke-width="3"/><circle cx="162" cy="141" r="26" fill="#20281d"/><circle cx="160" cy="139" r="25" fill="url(#${id}-sphere-sun)" stroke="#d5be84" stroke-width=".8"/>
    ${[[78,145,11,'jade'],[216,110,14,'copper'],[246,188,10,'blue'],[123,195,8,'ivory']].map(([x,y,r,c])=>`<circle cx="${x+1}" cy="${y+1}" r="${r}" fill="#152720"/><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id}-sphere-${c})" stroke="#b5aa86" stroke-opacity=".4" stroke-width=".6"/>${path(`m${x-r*.5} ${y-r*.5}q${r*.3} -${r*.25} ${r*.7} -${r*.12}`,'#fff2d4',.5,.7)}`).join('')}${path('M83 157q51 23 116 18','#ebd19c',.5,.7)}`;
  return '';
}
function hardwareDetail(key,id){
  if(key==='tool-compass')return `${path('m108 243 47-151m17 3 35 140','#fff1bd',.7,.85)}${path('m111 247 44-133m16 1 34 130','#795b33',.6,.8)}${ring(160,82,9,id)}${path('m156 78 8 8','#574c38',.8,1)}<rect x="157" y="162" width="7" height="20" rx="1" fill="url(#${id}-steel)"/>${[165,169,173,177].map(y=>path(`M158 ${y}h5`,'#435754',.8,.7)).join('')}${path('m101 262 6-13m104 1 3 11','#f3f3db',.75,.8)}`;
  if(key==='tool-ruler')return `<path d="M76 259 224 64v195Zm34-21h91V118Z" fill="url(#${id}-grain)" fill-rule="evenodd"/>${path('m83 254 136-179v180H86m28-21h82V134','#ebc88b',.6,.8)}${[0,1,2,3,4].map(i=>`<text x="${105+i*23}" y="247" fill="#c9aa70" font-size="5" font-family="Georgia,serif">${i+1}</text>`).join('')}`;
  if(key==='tool-sextant')return `${ring(150,88,6,id)}${ring(85,241,5,id)}${path('m79 244 136-113m-125 115q65 30 142-5','#fff1c4',.62,.8)}<ellipse cx="232" cy="159" rx="3" ry="7" fill="url(#${id}-glass)" stroke="#cce2d6" stroke-width=".7"/>${path('M228 154v7','#e7f0db',.75,.9)}`;
  if(key==='tool-abacus')return `<rect x="62" y="84" width="197" height="162" rx="6" fill="url(#${id}-grain)" fill-opacity=".4"/>${path('M65 239V88h189m-178 7v135h168','#e0c397',.5,.9)}${[[68,90],[253,90],[68,240],[253,240]].map(([x,y])=>ring(x,y,2.5,id)).join('')}${Array.from({length:6},(_,i)=>Array.from({length:4},(_,j)=>`<ellipse cx="${88+i*29}" cy="${112+j*29+(i%2?5:0)}" rx="10.5" ry="6.5" fill="url(#${id}-sphere-${j?'copper':'ivory'})"/>${path(`M${81+i*29} ${110+j*29+(i%2?5:0)}q6-3 12 0`,'#f4d8ab',.4,.65)}`).join('')).join('')}`;
  if(key==='face-glasses')return `${path('M126 129a14 14 0 0 1 21-9m21 9a14 14 0 0 1 20-9','#fff2cf',.75,.7)}${ring(121,127,1.5,id)}${ring(201,127,1.5,id)}${path('m132 123 4-3m37 3 5-3','#fff8e0',.7,1.7)}`;
  if(key==='face-star')return `${path('M125 137h28m15 0h27','#e4bf8d',.65,.7)}${path('m129 140 6 4m36-4 6 4','#f6efd9',.55,1)}${ring(123,136,1.2,id)}${ring(198,136,1.2,id)}`;
  if(key==='face-square')return `${path('M126 123h27m16 0h27','#ddba84',.65,.75)}${path('m129 126 8-3m35 3 9-3','#f3ead4',.6,1.2)}${ring(122,124,1.1,id)}${ring(200,124,1.1,id)}`;
  if(key==='face-monocle')return `${path('M166 129a15 15 0 0 1 22-10','#fff0cc',.8,.8)}${ring(181,149,1.6,id)}${path('m172 125 6-5','#f8f1df',.6,1.8)}`;
  if(key==='hat-cap'||key==='hat-party')return `${[0,1].map(side=>Array.from({length:key==='hat-party'?7:4},(_,i)=>path(`m${(side?201:118)-6} ${96+i*15}q8-7 14 1m-13 3q6-5 12 0m-10 3q5-3 8 0`,'#fff6e2',.45,.6)).join('')).join('')}${path('m132 78q6-10 18-13m25 1q14 6 20 18','#fff6e2',.5,.65)}`;
  if(key==='hat-crown')return `${path('m116 85 78-3m-75 12 80-4','#debe83',.55,.65)}${Array.from({length:5},(_,i)=>path(`m${174+i*6} ${69-i*2} 3 2m-5-1 3-3`,'#fae5b2',.65,.65)).join('')}`;
  if(key==='hat-graduate')return `${path('m94 62 67 22 66-24M125 91l67-1','#ddc79b',.4,.7)}${[216,219,222,225].map(x=>path(`M${x} 114v12`,'#f1d99c',.7,.7)).join('')}`;
  if(key==='hat-laurel')return Array.from({length:4},(_,i)=>path(`m${116+i*10} ${83+i*3} 5 4m${203-i*10} ${83+i*3}-6 4`,'#fff0bd',.65,.7)).join('');
  if(key==='pen-fountain')return `<g transform="rotate(18 160 160)"><rect x="147" y="74" width="25" height="157" rx="8" fill="url(#${id}-lacquer)"/>${path('M151 81v135','#d1dac3',.32,.9)}<path d="M147 111h25m-25 5h25m-25 107h25" stroke="url(#${id}-gold)" stroke-width="3"/><path d="m153 77v57q0 5 7 5" fill="none" stroke="url(#${id}-gold)" stroke-width="3.2"/>${path('m151 235 8 29 7-27m-7 3v17','#fff1c7',.65,.7)}${path('m151 239 4 9m10-10-3 10','#886c40',.8,.6)}</g>`;
  if(key==='pen-quill')return `${Array.from({length:18},(_,i)=>path(`m${130+i*3} ${222-i*8}q${i<10?18:13} -5 ${i<10?28:18} -${18+i%3}`,'#fff7e6',.6,.6)).join('')}${path('M122 251q18-100 67-180','#fff4d4',.7,.8)}${path('M125 229q17-87 52-139','#8c795b',.22,1.5)}`;
  if(key==='pen-chalk')return `<g transform="rotate(-13 160 160)">${path('M114 107v79m42-102v101m41-63v64','#fff8e9',.6,1.4)}<path d="M99 196h127v61H99z" fill="url(#${id}-grain)"/>${[[102,200],[222,200],[102,254],[222,254]].map(([x,y])=>ring(x,y,1.6,id)).join('')}</g>`;
  if(key==='invention-calculator')return `<path d="m52 123 174-13 41 49v88l-206 7-15-18Z" fill="url(#${id}-grain)"/>${path('m55 126 167-10 30 38m-186 17 185-10m-185 77 183-8','#edcf97',.58,.8)}${[0,1,2,3,4,5].map(i=>`<circle cx="${86+i*27}" cy="217" r="9" fill="none" stroke="#d4b67e" stroke-width="2.5" stroke-dasharray="2 2"/>${ring(86+i*27,216,6.3,id)}${path(`M${79+i*27} 186h14`,'#17241e',.85,2)}`).join('')}${[[66,178],[247,173],[68,232],[247,226]].map(([x,y])=>ring(x,y,1.9,id)).join('')}`;
  return '';
}
export function finishAccessory(key,slot,id,raw){
  const shape=slot==='invention'?richInvention(key,id)||raw:raw;
  return `<g filter="url(#${id}-${slot==='face'?'optical-shadow':'relief'})">${shape}${hardwareDetail(key,id)}</g>`;
}
