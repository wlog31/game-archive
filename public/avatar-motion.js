// Seconds per blink, head and arm cycle; head and arm tilt in degrees; shoulder x of the raised arm.
const rhythms={
  'body-mint':[7.1,9.5,10.8,.9,1.2,202],
  'body-peach':[5.8,7.8,6.4,1.4,-3.2,118],
  'body-lilac':[6.5,10.2,9.6,-1.2,1.8,202],
  'body-sky':[5.2,7.2,7.6,1.5,2.4,202],
  'body-umber':[6.8,8.6,9.2,1.3,.7,202],
  'body-ink':[7.6,10.8,11.5,.9,0,160],
};
export function portraitMotionStyle(key,instance){
  const [blink,head,gesture,tilt,arm,pivot]=rhythms[key],phase=(instance*.73%4).toFixed(2);
  return `--blink-period:${blink}s;--motion-phase:-${phase}s;--head-period:${head}s;--gesture-period:${gesture}s;--head-tilt:${tilt}deg;--gesture-tilt:${arm}deg;--arm-pivot:${pivot}px`;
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
