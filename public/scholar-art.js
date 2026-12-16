import {portraitEars,facialFeatures,portraitHands,portraitStances} from './scholar-anatomy.js';
import {materialDefinitions,faceVolume,garmentVolume,hairDetail,beardDetail,finishAccessory} from './scholar-finishes.js';
// Six individual portrait drawings share accessory anchors, not a recolored body.
const people={
  'body-mint':{name:'기하학자 레온',skin:'#d7b18a',light:'#f1d5ad',shadow:'#98704e',coat:'#e5d7b6',dark:'#84785f',ink:'#214b49',hair:'#dedbd1'},
  'body-peach':{name:'해석학자 아다',skin:'#9d654a',light:'#c38a64',shadow:'#5b382e',coat:'#873d48',dark:'#49252f',ink:'#e0b577',hair:'#342b29'},
  'body-lilac':{name:'천문학자 소연',skin:'#e2bba1',light:'#f3d9bd',shadow:'#b08470',coat:'#344d71',dark:'#172c44',ink:'#baa578',hair:'#252c37'},
  'body-sky':{name:'발명가 테오',skin:'#e2ad88',light:'#f5d2ac',shadow:'#b27c5b',coat:'#94704f',dark:'#4f392d',ink:'#d9c6a2',hair:'#925034'},
  'body-umber':{name:'수론학자 바실',skin:'#c19269',light:'#e0b68b',shadow:'#805a43',coat:'#3c6254',dark:'#1f3a35',ink:'#c6aa73',hair:'#3c302b'},
  'body-ink':{name:'논리학자 이네스',skin:'#bf9075',light:'#dfb69a',shadow:'#805b4c',coat:'#6b536f',dark:'#372c45',ink:'#e2d5be',hair:'#282c38'},
};
const rooms={
  'background-night':{top:'#25423c',bottom:'#101f20',accent:'#a5b4a0'},
  'background-sunset':{top:'#4e3b30',bottom:'#201d20',accent:'#c6aa7b'},
  'background-ocean':{top:'#27394e',bottom:'#101d30',accent:'#c0c6b5'},
  'background-gold':{top:'#655137',bottom:'#28241f',accent:'#e1c68c'},
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const line=(d,color='#dfd2b6',opacity='.45',width='1')=>`<path d="${d}" fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
let serial=0;
function defs(id,p,b){return `<defs>
  <linearGradient id="${id}-room" x2=".7" y2="1"><stop stop-color="${b.top}"/><stop offset="1" stop-color="${b.bottom}"/></linearGradient>
  <radialGradient id="${id}-light"><stop stop-color="#e6d6ae" stop-opacity=".21"/><stop offset="1" stop-color="#e6d6ae" stop-opacity="0"/></radialGradient>
  <radialGradient id="${id}-skin" cx=".27" cy=".23" r=".95"><stop stop-color="${p.light}"/><stop offset=".42" stop-color="${p.skin}"/><stop offset=".78" stop-color="${p.shadow}"/><stop offset="1" stop-color="#624c3e"/></radialGradient>
  <radialGradient id="${id}-coat" cx=".28" cy=".15" r="1"><stop stop-color="${p.coat}"/><stop offset=".38" stop-color="${p.coat}"/><stop offset=".88" stop-color="${p.dark}"/><stop offset="1" stop-color="#172320"/></radialGradient>
  <linearGradient id="${id}-gold" x1="0" x2=".9" y2=".6"><stop stop-color="#fff0c2"/><stop offset=".17" stop-color="#d7b67a"/><stop offset=".39" stop-color="#8c6d40"/><stop offset=".51" stop-color="#e6ce98"/><stop offset=".68" stop-color="#ae8b52"/><stop offset=".9" stop-color="#75603e"/><stop offset="1" stop-color="#b49c6e"/></linearGradient>
  <linearGradient id="${id}-paper" x1="0" x2=".8" y2="1"><stop stop-color="#f3e6c8"/><stop offset=".5" stop-color="#d9c59c"/><stop offset="1" stop-color="#b6a07c"/></linearGradient>
  <radialGradient id="${id}-hair" cx=".3" cy=".2" r=".9"><stop stop-color="${p.hair}"/><stop offset=".35" stop-color="${p.hair}"/><stop offset=".9" stop-color="${p.hair==='#dedbd1'?'#8b9190':'#161d25'}"/><stop offset="1" stop-color="${p.hair==='#dedbd1'?'#727d7b':'#101820'}"/></radialGradient>
  <radialGradient id="${id}-wig" cx=".3" cy=".22" r=".9"><stop stop-color="#fff6e0"/><stop offset=".3" stop-color="#ded9c9"/><stop offset=".7" stop-color="#aaa99e"/><stop offset="1" stop-color="#697876"/></radialGradient>
  <linearGradient id="${id}-wood" x2=".5" y2="1"><stop stop-color="#9a7050"/><stop offset=".45" stop-color="#5a3c2c"/><stop offset="1" stop-color="#302820"/></linearGradient>
  <radialGradient id="${id}-glass" cx=".3" cy=".23" r=".85"><stop stop-color="#fff7e0" stop-opacity=".4"/><stop offset=".28" stop-color="#d1e3d8" stop-opacity=".07"/><stop offset=".7" stop-color="#6d9a99" stop-opacity=".08"/><stop offset=".93" stop-color="#93b4b0" stop-opacity=".32"/><stop offset="1" stop-color="#e4e5cf" stop-opacity=".4"/></radialGradient>
  <pattern id="${id}-linen" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 1h5M1 0v5" stroke="#ece3d4" stroke-opacity=".035" stroke-width=".6"/></pattern>
  ${materialDefinitions(id,p)}
  <clipPath id="${id}-clip"><rect width="320" height="320" rx="25"/></clipPath>
</defs>`;}
function backdrop(key,id){
  const b=rooms[key];let drawing='';
  if(key==='background-night')drawing=`<path d="M15 19h290v282H15z" fill="none" stroke="#a9a07a" stroke-opacity=".28" stroke-width="3"/><g fill="none" stroke="#d8ddc0" stroke-opacity=".28">${line('m25 109 31-52 32 52Zm8-13h47M56 58v51','#d8ddc0','.32')}<circle cx="251" cy="76" r="31"/><path d="M221 76h61m-31-31v62m-25-6 50-50M23 237h66m-52 17h40M236 222l38-29 26 51Z"/></g><g fill="#e1e2c9" opacity=".34" font-family="Georgia,serif" font-style="italic" font-size="13"><text x="24" y="154">a² + b² = c²</text><text x="230" y="141">∫ f(x) dx</text><text x="24" y="198">π = 3.1415…</text><text x="241" y="270">Σ n²</text></g>`;
  if(key==='background-sunset')drawing=`${[50,136,222,308].map(y=>`<path d="M12 ${y}h296v7H12z" fill="#231e1b" stroke="#bb9060" stroke-opacity=".25"/>${Array.from({length:13},(_,i)=>{const x=19+i*23,h=39+(i*7%22);return `<rect x="${x}" y="${y-h}" width="${14+i%4}" height="${h}" rx="1" fill="${['#73523e','#3e5147','#7d6547','#55465b'][i%4]}"/><path d="M${x+3} ${y-h+7}h8m-8 4h8m-8 ${h-22}h8" stroke="#d1af77" stroke-opacity=".4" stroke-width=".8"/>`;}).join('')}`).join('')}<path d="M9 0h8v320H9m294-320h8v320h-8" fill="#715339"/>`;
  if(key==='background-ocean')drawing=`<g fill="none" stroke="#d1c49e" stroke-opacity=".23">${[80,110,139,155].map(r=>`<circle cx="160" cy="146" r="${r}"/>`).join('')}<ellipse cx="160" cy="146" rx="149" ry="59" transform="rotate(-29 160 146)"/><path d="M0 146h320M160 0v302"/>${Array.from({length:24},(_,i)=>`<path d="M160 1v${i%3?5:10}" transform="rotate(${i*15} 160 146)"/>`).join('')}</g>${[[35,69],[65,42],[270,71],[281,127],[38,212],[256,254],[111,28]].map(([x,y])=>`${line(`M${x-4} ${y}h8m-4-4v8`,'#e7d9ac','.6','.8')}${dot(x,y,1.2,'#eee1bb')}`).join('')}<path d="m32 73 30-28 48-12m165 41 11 49-30 128" fill="none" stroke="#d7c8a1" stroke-opacity=".3"/>`;
  if(key==='background-gold')drawing=`${[108,129,147].map((r,i)=>`<path d="M${160-r} 320V133a${r} ${r} 0 0 1 ${r*2} 0v187" fill="none" stroke="#ddc18c" stroke-opacity="${.35-i*.08}" stroke-width="${i?1:5}"/>`).join('')}<circle cx="160" cy="132" r="82" fill="none" stroke="#e7ce98" stroke-opacity=".2"/><path d="m160 50 71 123H89Zm-71 41h142l-71 123Z" fill="none" stroke="#e7ce98" stroke-opacity=".18"/><path d="M26 289h268m-268 10h268" stroke="#ccb587" stroke-opacity=".3"/>`;
  return `<rect width="320" height="320" fill="url(#${id}-room)"/>${drawing}<ellipse cx="142" cy="131" rx="149" ry="171" fill="url(#${id}-light)"/>${line('M19 33V19h14m254 0h14v14M19 287v14h14m254 0h14v-14',b.accent,'.2','.8')}`;
}
const skin=(d,id)=>`<path d="${d}" fill="url(#${id}-skin)" stroke="#6b4c3e" stroke-opacity=".4" stroke-width=".9"/>`;
function portraitParts(key,id,p,wig){
  const coat=d=>`<path d="${d}" fill="url(#${id}-coat)" stroke="${p.dark}" stroke-width="1.1"/><path d="${d}" fill="url(#${id}-linen)"/>`;
  let body='',back='',head='',hair='';
  if(key==='body-mint'){
    body=`${coat('M128 198 81 213q-27 9-40 47L23 320h271l-21-66q-11-33-54-41l-32-17Z')}<path d="m115 205 80 3-15 112H98Z" fill="#1c4846"/><path d="m123 199-28 18 25 103H48l19-72m128-48 34 21-37 99h64l-7-78" fill="url(#${id}-paper)" stroke="#a59472"/>${line('m93 226-18 81m29-76-12 70m120-76-14 70m32-61-12 65','#7c745f','.55')}${skin('M125 182h61l-5 35-25 14-26-19Z',id)}<path d="m84 242 13 69 23-6-13-68Z" fill="url(#${id}-paper)" stroke="#a89470"/><ellipse cx="95" cy="239" rx="13" ry="5" fill="#d8c59f" stroke="#a38e6e"/>${line('m92 251 5 39m-2-35 4 32','#927d5c','.6')}`;
    head=skin('M119 96c-2-21 12-34 37-34 25 0 43 13 45 35l-2 36c-1 17-7 31-18 42-7 7-15 12-23 13-10-2-20-8-26-17-9-12-13-25-13-39Z',id);
    back=wig?'':`<path d="M122 88q-29 5-26 35l12 32 17-3m72-67q27 5 24 35l-13 33-14-4" fill="url(#${id}-hair)" stroke="#aaa99d"/>`;
    hair=wig?'':`${line('m110 99-7 21 9 22m95-44 8 19-9 24','#f3e9d5','.6','2')}<path d="M125 98q-11-30 14-33m36-1q27 0 24 30" fill="none" stroke="#e2ded0" stroke-width="8"/>`;
  }else if(key==='body-peach'){
    body=`${coat('M119 202q-38 5-57 32l-24 86h249l-23-83q-10-25-62-35Z')}<path d="m137 204 43-2 28 118h-99Z" fill="#cfa163"/>${skin('M137 179h45v39q-24 16-45-1Z',id)}<path d="m120 202-22 26 32 20 13-30m54-16 23 29-30 19-11-32" fill="#a95659" stroke="#542a36"/>${line('m101 251-18 57m139-57 17 54','#e9b596','.28','1.5')}<path d="M157 219v101" stroke="#d4b38a" stroke-width="1.2"/>${dot(158,235,6,'#b79150')}${dot(158,235,3.2,'#e2c485')}<path d="m87 263 73 12 74-10-3 44-70 10-74-12Z" fill="#3d3331" stroke="#d2b28a"/><path d="m89 261 71 11v42l-66-13Zm73 11 67-10-5 38-62 14Z" fill="url(#${id}-paper)"/>${line('m100 273 48 7m-48 2 48 7m-45 2 45 7m25-20 44-7m-44 15 43-7m-43 15 40-7','#947c57','.65')}`;
    back=wig?'':`<path d="M111 181q-41-4-38-35-18-22 1-44-5-32 24-40 8-31 38-26 29-22 51-3 32-6 45 23 31 12 23 40 20 24 1 46 1 31-37 39Z" fill="url(#${id}-hair)" stroke="#665044"/>${Array.from({length:16},(_,i)=>{const angle=i*Math.PI/8,x=160+Math.cos(angle)*78,y=108+Math.sin(angle)*66;return `<path d="M${x-6} ${y+7}q-9-14 5-18 11 2 4 12" fill="none" stroke="#96745a" stroke-opacity=".4" stroke-width="1.5"/>`;}).join('')}`;
    head=skin('M121 102c1-21 15-33 38-33 24 0 39 14 40 35l-2 35c-1 13-6 25-14 34-6 7-14 12-23 13-9-1-18-6-24-13-9-9-14-22-14-35Z',id);
    hair=wig?'':`<path d="M116 116q-5-54 40-56 48-3 48 52l-19-23-13 9-18-14-17 12-10 19Z" fill="url(#${id}-hair)"/>${line('m129 91q13-22 31-17m8 1q22-2 27 24','#9d775b','.45','1.5')}`;
  }else if(key==='body-lilac'){
    body=`${coat('M137 195q-45 5-66 34L47 320h238l-32-97-58-24Z')}<path d="m143 202 31 1 8 117h-39Z" fill="#d1c5a7"/>${skin('M140 177h40v34l-19 12-20-10Z',id)}<path d="m137 195 23 20 24-19 16 19-33 24-39-29Z" fill="#203750" stroke="#a5916b"/>${line('m176 240 6 80m-86-91-20 72m162-65 25 66','#a4b2bd','.35','1.2')}${[246,265,284,303].map(y=>dot(175,y,2.4,'#c8ae70')).join('')}<path d="m207 232 3 7 8 1-6 5 2 8-7-4-6 4 1-8-6-5 8-1Z" fill="url(#${id}-gold)"/><path d="m96 291 47 7-1 22H89Z" fill="#243a54"/>`;
    back=wig?'':`<path d="M112 113q-9-56 48-61 55-3 51 60l-13 62-78-4Z" fill="url(#${id}-hair)"/><ellipse cx="173" cy="43" rx="32" ry="22" fill="url(#${id}-hair)" stroke="#55545c"/>${line('M151 42q16-17 39 1m-34 6 29 1','#8a8278','.5')}${Array.from({length:8},(_,i)=>`<ellipse cx="${115-i*.6}" cy="${168+i*12}" rx="10" ry="10" fill="${i%2?'#27303b':'#353b45'}" stroke="#797571" stroke-opacity=".5"/>`).join('')}<path d="M103 260h14v7h-14z" fill="#a48a58"/>`;
    head=skin('M120 103c1-22 15-35 38-35 23 1 38 14 39 36l-1 31c0 14-5 27-13 37-7 8-15 13-24 14-8-2-16-7-22-14-10-12-15-25-16-39Z',id);
    hair=wig?'':`<path d="M118 115q-16-54 39-57 47-4 44 54-17-16-27-33-13 24-47 28l-4 22Z" fill="url(#${id}-hair)"/>${line('M131 94q24-8 38-27m7 7q5 18 17 25','#8b8581','.4','1.2')}`;
  }else if(key==='body-sky'){
    body=`<path d="M119 201q-46 7-63 34l-20 85h250l-23-84q-16-29-63-35Z" fill="url(#${id}-paper)" stroke="#98886e"/>${skin('M139 178h45v40l-23 13-24-16Z',id)}<path d="m130 203 30 17-18 23-20-33m67-7-28 17 18 23 21-33" fill="#e9d9b7" stroke="#b09c7d"/>${coat('M112 215h20v26h60v-27h19l16 106H94Z')}<path d="M121 217v48m81-48v48" stroke="#4d3426" stroke-width="10"/>${dot(121,258,4,'#d3b67c')}${dot(202,258,4,'#d3b67c')}<path d="M126 282h69v38h-69z" fill="#77553f" stroke="#c39b6b"/>${line('M131 287h59m-55 7v20m48-20v20','#e6c799','.5','.9')}<path d="m61 253 29 7-10 27-34-6" fill="#d4c19b" stroke="#a18c6d"/>`;
    head=skin('M119 101c2-21 18-33 40-33 24 0 39 13 40 35l-1 33c-1 14-6 28-15 38-6 7-14 12-23 13-9-1-18-7-24-14-10-12-15-25-16-39Z',id);
    hair=wig?'':`<path d="m114 117-7-34 14-16-5-18 27 9 12-20 15 16 27-10-2 20 23 9-14 23-9 23-8-27-16 7-8-15-16 13-15-3-11 24Z" fill="url(#${id}-hair)" stroke="#6e3f2c"/>${line('m124 78 17-12m10 4 8-17m7 22 19-15m-45 28 15-8','#e1a56e','.5','2')}`;
  }else if(key==='body-umber'){
    body=`${coat('M115 201q-62 0-78 48L14 320h294l-21-73q-19-43-81-45Z')}<path d="m139 209 44-1 15 112h-72Z" fill="url(#${id}-paper)"/>${skin('M135 176h50v45l-26 13-24-16Z',id)}<path d="m114 204 20 23 25-9 24 10 24-22-6 35-41 14-40-17Z" fill="#345548" stroke="#8e9b7d"/><path d="m141 220 17 10-16 9-6-9m26-1 19-10 4 11-7 9Z" fill="#503836"/>${dot(159,231,4,'#7d5d4c')}${[263,282,301].map(y=>dot(163,y,3,'#b9a171')).join('')}<path d="M205 260q35 34-14 43" fill="none" stroke="#c8ac72" stroke-width="2"/><circle cx="205" cy="263" r="8" fill="url(#${id}-gold)"/><circle cx="205" cy="263" r="5" fill="#ddd0ad"/>${line('M205 259v4l3 2','#6f6045','1','.8')}<path d="m58 259 35 6-6 55H50Z" fill="#6b3f36" stroke="#d0b489"/>${line('m62 265 26 5m-29 37 26 5','#d2b483','.75','2')}`;
    back=wig?'':`<path d="M115 124q-24-32 1-59 20-21 57-15 41 3 45 42l-8 35-18-28-64 4Z" fill="url(#${id}-hair)"/>`;
    head=skin('M116 102c0-22 17-34 43-34 28 1 44 14 46 36l3 31c2 16-4 30-15 41-9 9-20 15-31 16-13-1-25-7-34-17-10-11-15-25-14-40Z',id);
    hair=wig?'':`<path d="M116 111q-15-44 27-49 47-13 61 22l3 32-17-25-23-9-26 9-17 1Z" fill="url(#${id}-hair)"/>${line('m129 77q25-15 51-2m-37 6 15-7','#a78d72','.35','2')}`;
  }else{
    body=`<path d="M125 200q-40 4-58 30l-25 90h242l-31-93-56-24Z" fill="url(#${id}-paper)" stroke="#9c8e7c"/>${skin('M142 176h40v38l-21 17-22-17Z',id)}${coat('m112 209 26 5 23 29 22-29 26-5 18 111H94Z')}<path d="m137 204 25 18-17 22-17-29m56-11-22 18 14 23 19-30" fill="#ede0c3" stroke="#b9a589"/>${line('m112 234 4 82m88-82-7 82m-69-63 55 52m-56-38 42 38','#d5bccf','.25','.8')}<path d="m207 252 32 2-2 66h-41Z" fill="#463744" stroke="#b9a183"/><path d="m209 258 22 2-2 52h-27" fill="url(#${id}-paper)"/>`;
    back=wig?'':`<path d="M109 164q-10-25 1-73 9-36 51-35 50-4 54 48l-3 82-30-11-56 11Z" fill="url(#${id}-hair)"/>`;
    head=skin('M123 103c1-20 14-33 36-33 23 0 38 13 39 34l-3 32c-1 15-6 28-14 38-6 7-14 12-22 13-8-2-16-7-22-15-9-11-15-24-15-38Z',id);
    hair=wig?'':`<path d="M110 151q-8-78 48-91 50-5 53 53l-4 72-19-11 5-65-17-23q-24 31-53 26l-8 57Z" fill="url(#${id}-hair)"/><path d="M172 65q-5 24-32 38l-11 1q30-19 29-39Z" fill="#c4bfb2"/>${line('m180 74q19 17 18 63m-74-33q-9 21-7 44','#807e7e','.4','1.2')}`;
  }
  return {body,back,head,hair,features:facialFeatures(key,id,p)};
}

function hairpiece(key,id){
  if(key==='hat-cap'||key==='hat-party'){
    const long=key==='hat-party',bottom=long?207:171;
    return `<path d="M111 116q-8-61 47-64 57-3 58 64l-19-18-34-25-35 27Z" fill="url(#${id}-wig)" stroke="#9d9e94"/><path d="M158 57v25m8-25v25" stroke="#8d938f" stroke-width="1.2"/>
      ${[0,1].map(side=>`<g transform="translate(${side?201:118} 99)">${Array.from({length:long?7:4},(_,i)=>`<ellipse cx="${side?i*.3:-i*.3}" cy="${i*15}" rx="${long?13:11}" ry="11" fill="url(#${id}-wig)" stroke="#8d948e" stroke-width=".8"/>${line(`m${side?1:-4} ${i*15-4}q-6 2-1 8`,'#f8f1e1','.7','1.4')}`).join('')}</g>`).join('')}${line('M130 82q9-16 23-18m21 0q20 6 26 21','#fff6e5','.6','2')}${long?`<path d="m206 ${bottom-13} 10 5 9-9 5 13-14 1-11 9Z" fill="#3c4447"/>`:''}`;
  }
  if(key==='hat-crown')return `<path d="M102 86q-8-43 55-48 61-8 72 25 5 23-28 31l-82 3Z" fill="#34323b" stroke="#9b8763"/><path d="m109 84 91-3 6 15-90 4Z" fill="#272830" stroke="#ab9163"/>${line('M117 64q28-17 62-12m-59 18q26-13 62-11','#6c6264','.65','1.5')}${Array.from({length:6},(_,i)=>`<path d="m${171+i*6} ${73-i*2}q-7-4-3-9 8 0 7 7" fill="url(#${id}-gold)"/>`).join('')}`;
  if(key==='hat-graduate')return `<path d="M119 67h81l-5 33-72 2Z" fill="#202b31" stroke="#716f62"/><path d="m89 62 69-26 76 24-72 29Z" fill="#303e45" stroke="#a69a76"/>${line('m103 63 56-21 60 19','#a1a395','.35')}${dot(161,62,3,'#d7b870')}<path d="m162 63 59 1v49" fill="none" stroke="#c6a560" stroke-width="2"/><path d="m216 110-4 19h16l-4-19Z" fill="url(#${id}-gold)"/>`;
  if(key==='hat-laurel')return `<path d="M113 86q45 22 91-1" fill="none" stroke="#a88b53" stroke-width="3"/>${[0,1,2,3].map(i=>`<path d="m${118+i*10} ${87+i*3}q-17-9-9-16 13 1 12 14m${82-i*10} ${87+i*3}q17-9 9-16-13 1-12 14" fill="url(#${id}-gold)" stroke="#e3ce9c" stroke-width=".6"/>`).join('')}`;
  return '';
}
function spectacles(key,id){
  if(key==='face-glasses')return `<g fill="url(#${id}-glass)" stroke="url(#${id}-gold)" stroke-width="2"><circle cx="140" cy="132" r="15"/><circle cx="181" cy="132" r="15"/><path d="M155 130q5-4 11 0m-42-2-9-3m81 3 9-3" fill="none"/></g>${line('m130 130 12-10m30 10 12-10','#fff1d4','.4','1.1')}`;
  if(key==='face-star')return `<path d="M123 136h33q0 17-16 17t-17-17m42 0h33q0 17-16 17t-17-17" fill="url(#${id}-glass)" stroke="#6f4c37" stroke-width="3"/><path d="M156 139h9m-42-2-10-7m85 7 9-7" stroke="#c1a16c" stroke-width="1.5"/>`;
  if(key==='face-monocle')return `<circle cx="181" cy="132" r="17" fill="url(#${id}-glass)" stroke="url(#${id}-gold)" stroke-width="2.5"/>${line('m184 146q27 34 10 54q-6 10-12 13','#c6ac76','.9','1.2')}${line('m171 129 11-9','#f3e6c5','.5')}`;
  if(key==='face-square')return `<g fill="url(#${id}-glass)" stroke="#684a37" stroke-width="3.5"><rect x="123" y="119" width="33" height="26" rx="5"/><rect x="166" y="119" width="33" height="26" rx="5"/><path d="M156 126h10m-44-2-10-2m88 2 9-2" fill="none"/></g>${line('m127 123 22-1m22 1h23','#c49c64','.5','1')}`;
  return '';
}
function instrument(key,id){
  if(key==='tool-compass')return `<path d="m152 69-53 178 12 5 48-135 45 135 12-5-50-178Z" fill="url(#${id}-gold)" stroke="#785b37" stroke-width="1.4"/><path d="m105 249-7 24 13-20m94 1 12 19-4-27" fill="#9ca49e" stroke="#4c5756"/><circle cx="160" cy="82" r="14" fill="url(#${id}-gold)" stroke="#e7d5a5"/><circle cx="160" cy="82" r="5" fill="#554935"/><path d="M127 172h67m-34-7v14" stroke="#9b927d" stroke-width="4"/>${line('m121 168 25-78m25 0 27 78','#f0dbab','.6','1.4')}`;
  if(key==='tool-ruler')return `<path d="M76 259 224 64v195Zm34-21h91V118Z" fill="url(#${id}-wood)" fill-rule="evenodd" stroke="#bc9c65" stroke-width="2"/>${Array.from({length:13},(_,i)=>line(`M${92+i*9} 255v-${i%3?7:13}`,'#e8cb89','.8','1')).join('')}${Array.from({length:12},(_,i)=>line(`M220 ${94+i*12}h-${i%3?7:12}`,'#e8cb89','.8','1')).join('')}`;
  if(key==='tool-sextant')return `<path d="M150 69 65 240q95 58 186-1Zm-3 48 61 115q-61 30-106 2Z" fill="url(#${id}-gold)" fill-rule="evenodd" stroke="#e1c58c" stroke-width="1.5"/><path d="m82 243 135-116" stroke="#9a773f" stroke-width="8"/><path d="m82 243 135-116" stroke="#e3c894" stroke-width="2"/><g transform="rotate(-15 171 160)"><rect x="125" y="150" width="110" height="18" rx="4" fill="url(#${id}-gold)" stroke="#6b563b"/><path d="M130 152h77v14h-77z" fill="#463c31"/><ellipse cx="232" cy="159" rx="5" ry="10" fill="#a2c1bd" stroke="#dec48b"/></g>${Array.from({length:15},(_,i)=>line(`M150 247v-${i%3?5:10}`,'#705839','.8','1').replace('<path ',`<path transform="rotate(${(i-7)*5} 150 69)" `)).join('')}`;
  if(key==='tool-abacus')return `<rect x="61" y="83" width="199" height="164" rx="7" fill="url(#${id}-wood)" stroke="#bd9761" stroke-width="3"/><rect x="74" y="95" width="173" height="138" fill="#2d2825"/>${Array.from({length:6},(_,i)=>`<path d="M${88+i*29} 95v138" stroke="#b9a880" stroke-width="2"/>${Array.from({length:4},(_,j)=>`<ellipse cx="${88+i*29}" cy="${112+j*29+(i%2?5:0)}" rx="11" ry="7" fill="${j===0?'#b59866':'#8f5d43'}" stroke="#d1ae79" stroke-width=".7"/>`).join('')}`).join('')}<path d="M74 135h173v6H74z" fill="#9e794b"/>`;
  return '';
}
function writingTool(key,id){
  if(key==='pen-quill')return `<path d="M124 241q-12-78 71-188 23 72-15 128-27 38-56 60Z" fill="url(#${id}-paper)" stroke="#ad9875" stroke-width="1.2"/><path d="M119 273q17-118 72-207" fill="none" stroke="#d3b57f" stroke-width="3"/>${Array.from({length:12},(_,i)=>line(`m${131+i*4} ${218-i*12} ${i<6?31:23} -${22+i%3*3}m-${i<6?31:23} ${22+i%3*3}-${i<6?10:16} -${25-i}`,'#8c7d64','.35','.9')).join('')}<path d="m117 267 6-2-4 24-5-1Z" fill="url(#${id}-gold)"/>`;
  if(key==='pen-fountain')return `<g transform="rotate(18 160 160)"><rect x="145" y="71" width="29" height="162" rx="10" fill="#293b3b" stroke="#c4a265" stroke-width="2"/><path d="M147 111h25m-25 5h25m-25 107h25" stroke="#d4b779" stroke-width="3"/><path d="m153 72v64q0 5 7 5" fill="none" stroke="#d6b678" stroke-width="4"/><path d="m146 232 14 43 14-43Z" fill="url(#${id}-gold)" stroke="#8a6b3f"/><path d="M160 241v30" stroke="#6c563a"/><circle cx="160" cy="242" r="3" fill="#756044"/></g>`;
  if(key==='pen-chalk')return `<g transform="rotate(-13 160 160)"><rect x="110" y="102" width="30" height="160" rx="4" fill="url(#${id}-paper)" stroke="#f4ead4"/><rect x="152" y="79" width="29" height="181" rx="4" fill="#e8e0cb" stroke="#f9f0db"/><rect x="193" y="116" width="25" height="144" rx="4" fill="#d3b084" stroke="#e9d0a5"/><path d="M96 193h133v68H96z" fill="url(#${id}-wood)" stroke="#c09a6e"/><path d="M103 202h119m-115 7v43m111-43v43" fill="none" stroke="#ddbc91" stroke-opacity=".6" stroke-dasharray="2 3"/></g>`;
  return '';
}
function invention(key,id){
  if(key==='invention-astrolabe')return `<circle cx="160" cy="170" r="91" fill="url(#${id}-gold)" stroke="#e5ce96" stroke-width="2"/><circle cx="160" cy="170" r="80" fill="#4f584b" stroke="#8e703e" stroke-width="2"/>${[28,49,69].map(r=>`<circle cx="160" cy="170" r="${r}" fill="none" stroke="#dfc48a" stroke-width="1.2"/>`).join('')}${Array.from({length:36},(_,i)=>`<path d="M160 85v${i%3?5:9}" stroke="#775c32" stroke-width="1" transform="rotate(${i*10} 160 170)"/>`).join('')}<path d="M90 170h140m-70-70v140m-56-14 110-113" stroke="#cfb782" stroke-width="1.2"/><path d="m89 211 136-82-9-8-133 84Z" fill="url(#${id}-gold)" stroke="#eddaa5"/><circle cx="160" cy="170" r="7" fill="#ead39b"/><circle cx="160" cy="63" r="13" fill="none" stroke="#c8aa70" stroke-width="7"/>`;
  if(key==='invention-orrery')return `<ellipse cx="160" cy="263" rx="77" ry="17" fill="url(#${id}-wood)" stroke="#bb975f"/><path d="M148 168h24v94h-24z" fill="url(#${id}-gold)"/>${[44,71,102].map((r,i)=>`<ellipse cx="160" cy="157" rx="${r}" ry="${r*.38}" fill="none" stroke="#d2b37b" stroke-width="2" transform="rotate(${i*28-28} 160 157)"/>`).join('')}<path d="M160 104v81m-85-31 165 7" stroke="#c6a263" stroke-width="3"/><circle cx="160" cy="139" r="25" fill="url(#${id}-gold)" stroke="#e9d9a5"/>${[[78,145,11,'#98a89b'],[216,110,14,'#9c704f'],[246,188,10,'#7492a1'],[123,195,8,'#c7ad88']].map(([x,y,r,c])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="#deceab" stroke-width="1"/>${line(`m${x-r*.4} ${y-r*.4} ${r*.55} -${r*.15}`,'#f1e0bd','.6','2')}`).join('')}`;
  if(key==='invention-calculator')return `<path d="m52 123 174-13 41 49v88l-206 7-15-18Z" fill="url(#${id}-wood)" stroke="#bc9d70" stroke-width="2"/><path d="m52 123 172-11 33 44-195 10Z" fill="url(#${id}-gold)" stroke="#dbc18b"/><path d="m63 175 190-7v62l-188 9Z" fill="#4a4031" stroke="#bb9962"/>${Array.from({length:6},(_,i)=>`<rect x="${77+i*27}" y="183" width="19" height="17" rx="2" fill="#252d2c" stroke="#c7ad78"/><text x="${86+i*27}" y="196" text-anchor="middle" fill="#dfd1ad" font-size="11" font-family="Georgia,serif">${[3,1,4,1,5,9][i]}</text><circle cx="${86+i*27}" cy="216" r="8" fill="url(#${id}-gold)" stroke="#e0c58a"/>${line(`M${86+i*27} 211v10`,'#795c33','1','1.3')}`).join('')}<path d="M267 180h20v-27h-10" fill="none" stroke="#c6ab76" stroke-width="7"/><circle cx="279" cy="152" r="6" fill="#544437"/>`;
  return '';
}
function object(key,slot,id){
  const raw=slot==='hat'?hairpiece(key,id):slot==='face'?spectacles(key,id):slot==='tool'?instrument(key,id):slot==='pen'?writingTool(key,id):slot==='invention'?invention(key,id):'';
  return raw?finishAccessory(key,slot,id,raw):'';
}
function portrait(look,id,p){
  const wig=['hat-cap','hat-party'].includes(look.hat),parts=portraitParts(look.body,id,p,wig),stance=portraitStances[look.body];
  return `<g transform="${stance.figure}" filter="url(#${id}-figure-shadow)">${parts.body}${garmentVolume(look.body,id,p)}<g transform="${stance.head}">${parts.back}${portraitEars(look.body,id,p)}<g filter="url(#${id}-head-shadow)">${parts.head}</g>${faceVolume(parts.head,id,p,look.body)}${parts.hair}${hairDetail(look.body,id,wig)}${parts.features}${beardDetail(look.body,id)}${object(look.hat,'hat',id)}${object(look.face,'face',id)}</g>${portraitHands(look.body,id,p)}</g>
    ${look.tool!=='tool-none'?`<g transform="translate(-20 160) scale(.49)">${object(look.tool,'tool',id)}</g>`:''}
    ${look.pen!=='pen-none'?`<g transform="translate(202 139) scale(.48)">${object(look.pen,'pen',id)}</g>`:''}
    ${look.invention!=='invention-none'?`<g transform="translate(78 190) scale(.53)">${object(look.invention,'invention',id)}</g>`:''}`;
}
export function scholarPortrait(look,className=''){
  const id=`sc-${++serial}`,p=people[look.body],b=rooms[look.background];
  return `<span class="player-avatar ${esc(className)}" role="img" aria-label="수학자 아바타 · ${p.name}"><svg viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${defs(id,p,b)}<g clip-path="url(#${id}-clip)">${backdrop(look.background,id)}${portrait(look,id,p)}<rect x=".75" y=".75" width="318.5" height="318.5" rx="24" fill="none" stroke="${b.accent}" stroke-opacity=".25" stroke-width="1.5"/></g></svg></span>`;
}
export function scholarProduct(item,look,className=''){
  const id=`sc-${++serial}`,p=people[look.body],b=rooms[look.background];let drawing;
  if(item.slot==='background')drawing=backdrop(item.id,id);
  else{
    let shape=object(item.id,item.slot,id),transform='';
    if(item.slot==='hat')transform='translate(-80 8) scale(1.5)';
    if(item.slot==='face')transform='translate(-178 -123) scale(2.1)';
    if(item.price===0){shape=`<circle cx="160" cy="153" r="56" fill="none" stroke="#aa9c80" stroke-width="1.4"/><path d="m121 192 78-78" stroke="#aa9c80" stroke-width="1.4"/>${line('M132 238h56','#b9a987','.35')}`;transform='';}
    drawing=`<rect width="320" height="320" fill="#202622"/><ellipse cx="160" cy="144" rx="155" ry="155" fill="url(#${id}-light)"/><circle cx="160" cy="153" r="112" fill="none" stroke="#c7b58c" stroke-opacity=".1"/><path d="M24 275h272" stroke="#c7b58c" stroke-opacity=".13"/><ellipse cx="166" cy="278" rx="83" ry="9" fill="#060d0a" opacity=".55" filter="url(#${id}-ground-blur)"/><ellipse cx="163" cy="276" rx="52" ry="3" fill="#070d09" opacity=".35"/><g transform="${transform}">${shape}</g>${line('M22 45V22h23m230 0h23v23M22 275v23h23m230 0h23v-23','#aa9c80','.25','.7')}`;
  }
  return `<span class="product-art ${esc(className)}" role="img" aria-label="${esc(item.name)} 상품 이미지"><svg viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${defs(id,p,b)}<g clip-path="url(#${id}-clip)">${drawing}</g></svg></span>`;
}
