const rhythms={
  'body-mint':[7.1,9.5,10.8,.45,.6],
  'body-peach':[5.8,7.8,8.4,.7,1.2],
  'body-lilac':[6.5,10.2,9.6,.6,.9],
  'body-sky':[5.2,7.2,7.6,.85,1.3],
  'body-umber':[6.8,8.6,9.2,.65,.8],
  'body-ink':[7.6,10.8,11.5,.4,.35],
};
export function portraitMotionStyle(key,instance){
  const [blink,head,gesture,tilt,arm]=rhythms[key],phase=(instance*.73%4).toFixed(2);
  return `--blink-period:${blink}s;--motion-phase:-${phase}s;--head-period:${head}s;--gesture-period:${gesture}s;--head-tilt:${tilt}deg;--gesture-tilt:${arm}deg`;
}
let enabled=true;
if(typeof document!=='undefined'){
  try{enabled=localStorage.getItem('playroom-avatar-motion')!=='off';}catch{}
  document.documentElement.dataset.avatarMotion=enabled?'on':'off';
}
export const avatarMotionEnabled=()=>enabled;
export const reducedAvatarMotion=()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export function setAvatarMotion(value){
  enabled=Boolean(value);
  if(typeof document!=='undefined')document.documentElement.dataset.avatarMotion=enabled?'on':'off';
  try{localStorage.setItem('playroom-avatar-motion',enabled?'on':'off');}catch{}
}
