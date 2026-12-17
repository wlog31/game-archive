import {portraitMotionStyle} from './avatar-motion.js';
import {renderVersion,itemBounds} from './avatar-renders.js';
// Characters, wearables and products are 3D renders baked by scripts/avatar3d. This module stacks
// the layers so that equipment stays interchangeable and the head, eyelids and arm can move.
const people={'body-mint':'기하학자 레온','body-peach':'해석학자 아다','body-lilac':'천문학자 소연','body-sky':'발명가 테오','body-umber':'수론학자 바실','body-ink':'논리학자 이네스'};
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
const render=name=>`/avatars/${name}.webp?v=${renderVersion}`;
const layer=(name,attributes='')=>`<image href="${render(name)}" width="320" height="320" ${attributes}/>`;
function defs(id,b){return `<defs>
  <linearGradient id="${id}-room" x2=".7" y2="1"><stop stop-color="${b.top}"/><stop offset="1" stop-color="${b.bottom}"/></linearGradient>
  <radialGradient id="${id}-light"><stop stop-color="#fbeac4" stop-opacity=".34"/><stop offset=".55" stop-color="#f0dcae" stop-opacity=".12"/><stop offset="1" stop-color="#e6d6ae" stop-opacity="0"/></radialGradient>
  <radialGradient id="${id}-vignette" cx=".45" cy=".4" r=".8"><stop offset=".55" stop-color="#050d0c" stop-opacity="0"/><stop offset="1" stop-color="#050d0c" stop-opacity=".5"/></radialGradient>
  <radialGradient id="${id}-shade"><stop stop-color="#040b0a" stop-opacity=".5"/><stop offset="1" stop-color="#040b0a" stop-opacity="0"/></radialGradient>
  <filter id="${id}-depth" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1.1"/></filter>
  <filter id="${id}-drop" x="-30%" y="-30%" width="170%" height="170%" color-interpolation-filters="sRGB"><feDropShadow dx="1.5" dy="3.5" stdDeviation="3" flood-color="#040b0a" flood-opacity=".5"/></filter>
  <clipPath id="${id}-clip"><rect width="320" height="320" rx="25"/></clipPath>
</defs>`;}
function backdrop(key,id){
  const b=rooms[key];let drawing='';
  if(key==='background-night')drawing=`<path d="M15 19h290v282H15z" fill="none" stroke="#a9a07a" stroke-opacity=".28" stroke-width="3"/><g fill="none" stroke="#d8ddc0" stroke-opacity=".28">${line('m25 109 31-52 32 52Zm8-13h47M56 58v51','#d8ddc0','.32')}<circle cx="251" cy="76" r="31"/><path d="M221 76h61m-31-31v62m-25-6 50-50M23 237h66m-52 17h40M236 222l38-29 26 51Z"/></g><g fill="#e1e2c9" opacity=".34" font-family="Georgia,serif" font-style="italic" font-size="13"><text x="24" y="154">a² + b² = c²</text><text x="230" y="141">∫ f(x) dx</text><text x="24" y="198">π = 3.1415…</text><text x="241" y="270">Σ n²</text></g>`;
  if(key==='background-sunset')drawing=`${[50,136,222,308].map(y=>`<path d="M12 ${y}h296v7H12z" fill="#231e1b" stroke="#bb9060" stroke-opacity=".25"/>${Array.from({length:13},(_,i)=>{const x=19+i*23,h=39+(i*7%22);return `<rect x="${x}" y="${y-h}" width="${14+i%4}" height="${h}" rx="1" fill="${['#73523e','#3e5147','#7d6547','#55465b'][i%4]}"/><path d="M${x+3} ${y-h+7}h8m-8 4h8m-8 ${h-22}h8" stroke="#d1af77" stroke-opacity=".4" stroke-width=".8"/>`;}).join('')}`).join('')}<path d="M9 0h8v320H9m294-320h8v320h-8" fill="#715339"/>`;
  if(key==='background-ocean')drawing=`<g fill="none" stroke="#d1c49e" stroke-opacity=".23">${[80,110,139,155].map(r=>`<circle cx="160" cy="146" r="${r}"/>`).join('')}<ellipse cx="160" cy="146" rx="149" ry="59" transform="rotate(-29 160 146)"/><path d="M0 146h320M160 0v302"/>${Array.from({length:24},(_,i)=>`<path d="M160 1v${i%3?5:10}" transform="rotate(${i*15} 160 146)"/>`).join('')}</g>${[[35,69],[65,42],[270,71],[281,127],[38,212],[256,254],[111,28]].map(([x,y])=>`${line(`M${x-4} ${y}h8m-4-4v8`,'#e7d9ac','.6','.8')}${dot(x,y,1.2,'#eee1bb')}`).join('')}<path d="m32 73 30-28 48-12m165 41 11 49-30 128" fill="none" stroke="#d7c8a1" stroke-opacity=".3"/>`;
  if(key==='background-gold')drawing=`${[108,129,147].map((r,i)=>`<path d="M${160-r} 320V133a${r} ${r} 0 0 1 ${r*2} 0v187" fill="none" stroke="#ddc18c" stroke-opacity="${.35-i*.08}" stroke-width="${i?1:5}"/>`).join('')}<circle cx="160" cy="132" r="82" fill="none" stroke="#e7ce98" stroke-opacity=".2"/><path d="m160 50 71 123H89Zm-71 41h142l-71 123Z" fill="none" stroke="#e7ce98" stroke-opacity=".18"/><path d="M26 289h268m-268 10h268" stroke="#ccb587" stroke-opacity=".3"/>`;
  return `<rect width="320" height="320" fill="url(#${id}-room)"/><g filter="url(#${id}-depth)">${drawing}</g><ellipse cx="136" cy="126" rx="165" ry="180" fill="url(#${id}-light)"/><rect width="320" height="320" fill="url(#${id}-vignette)"/>${line('M19 33V19h14m254 0h14v14M19 287v14h14m254 0h14v-14',b.accent,'.2','.8')}`;
}
// Products have very different shapes; fit each one by its measured render bounds.
function product(name,id,x,y,extent){
  const [left,top,width,height]=itemBounds[name],size=extent/Math.max(width,height);
  return `<image href="${render(`items/${name}`)}" x="${(x-(left+width/2)*size).toFixed(2)}" y="${(y-(top+height/2)*size).toFixed(2)}" width="${size.toFixed(2)}" height="${size.toFixed(2)}" filter="url(#${id}-drop)"/>`;
}
const suffix=id=>id.slice(id.indexOf('-')+1);
// Props stand on the lower edge of the portrait, clear of the face.
const prop=(name,id,x,extent)=>{const [,,width,height]=itemBounds[name];return product(name,id,x,313-extent*height/Math.max(width,height)/2,extent);};
function portrait(look,id){
  const who=suffix(look.body),face=suffix(look.face);
  return `<ellipse cx="166" cy="186" rx="150" ry="150" fill="url(#${id}-shade)"/>
    ${layer(`${who}/body`,'data-layer="body"')}
    <g class="scholar-motion scholar-head" data-head-assembly>${layer(`${who}/hat-${suffix(look.hat)}`,'data-layer="head"')}${who==='umber'?'':layer(`${who}/blink`,'class="scholar-eye-closed" opacity="0" data-layer="blink"')}${face==='none'?'':layer(`${who}/face-${face}`,'data-layer="glasses"')}</g>
    ${who==='ink'?'':`<g class="scholar-motion scholar-gesture">${layer(`${who}/arm`,'data-layer="arm"')}</g>`}
    ${look.tool==='tool-none'?'':prop(look.tool,id,49,90)}${look.pen==='pen-none'?'':prop(look.pen,id,275,90)}${look.invention==='invention-none'?'':prop(look.invention,id,163,80)}`;
}
export function scholarPortrait(look,className=''){
  const id=`sc-${++serial}`,b=rooms[look.background];
  return `<span class="player-avatar scholar-avatar ${esc(className)}" data-scholar="${look.body}" style="${portraitMotionStyle(look.body,serial)}" role="img" aria-label="수학자 아바타 · ${people[look.body]}"><svg viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${defs(id,b)}<g clip-path="url(#${id}-clip)">${backdrop(look.background,id)}${portrait(look,id)}<rect x=".75" y=".75" width="318.5" height="318.5" rx="24" fill="none" stroke="${b.accent}" stroke-opacity=".25" stroke-width="1.5"/></g></svg></span>`;
}
export function scholarProduct(item,look,className=''){
  const id=`sc-${++serial}`,b=rooms[look.background];let drawing;
  if(item.slot==='background')drawing=backdrop(item.id,id);
  else{
    const shape=item.price===0?`<circle cx="160" cy="153" r="56" fill="none" stroke="#aa9c80" stroke-width="1.4"/><path d="m121 192 78-78" stroke="#aa9c80" stroke-width="1.4"/>${line('M132 238h56','#b9a987','.35')}`:`<ellipse cx="160" cy="272" rx="96" ry="13" fill="url(#${id}-shade)"/>${product(item.id,id,160,152,item.slot==='face'?236:206)}`;
    drawing=`<rect width="320" height="320" fill="#27332e"/><ellipse cx="160" cy="144" rx="175" ry="175" fill="url(#${id}-light)"/><circle cx="160" cy="153" r="122" fill="none" stroke="#c7b58c" stroke-opacity=".1"/>${shape}${line('M22 45V22h23m230 0h23v23M22 275v23h23m230 0h23v-23','#aa9c80','.25','.7')}`;
  }
  return `<span class="product-art ${esc(className)}" role="img" aria-label="${esc(item.name)} 상품 이미지"><svg viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${defs(id,b)}<g clip-path="url(#${id}-clip)">${drawing}</g></svg></span>`;
}
