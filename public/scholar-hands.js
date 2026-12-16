// Every hand has a palm, four articulated fingers, and a separate opposable thumb.
// The finger ribbons overlap the palm at their roots, including in curled poses.
const poses={
  open:{palm:'M-7 26-11 14Q-14 6-11-2Q-8-8-2-8H6Q12-6 12 2L10 15 7 26Z',fingers:[[-8,-1,-11,-13,-13,-22],[-3,-6,-4,-19,-4,-29],[3,-6,4,-19,5,-27],[8,-2,11,-12,13,-19]],thumb:'M-10 13C-16 10-20 5-21 0c-1-4 3-6 5-2l7 7q5 3-1 8Z',thumbNail:[-18,0,-35]},
  relaxed:{palm:'M-7 25-11 13Q-14 4-10-3L-3-7 6-6Q12-4 12 4L10 15 7 25Z',fingers:[[-8,-1,-10,-10,-11,-17],[-3,-5,-3,-14,-2,-23],[3,-5,5,-14,7,-21],[8,-1,12,-8,15,-13]],thumb:'M-10 12q-8-3-9-10c-1-4 3-5 5-2l6 5q3 4-2 7Z',thumbNail:[-16,2,-35]},
  point:{palm:'M-7 25-11 13Q-13 6-10-3L-3-7H6Q12-4 12 5L10 16 7 25Z',fingers:[[-8,-1,-10,-22,-10,-34],[-3,-5,-1,-17,1,-7],[3,-5,6,-14,7,-5],[8,-1,12,-9,12,0]],thumb:'M-10 12q-6-2-9-9c-1-3 2-6 4-3l6 5q4 3-1 7Z',thumbNail:[-16,3,-30]},
  beard:{palm:'M-7 25-11 14Q-14 5-10-2L-3-8 5-7Q12-5 12 3L10 16 7 25Z',fingers:[[-8,-1,-17,-11,-16,-17],[-3,-6,-10,-20,-9,-23],[3,-6,0,-20,1,-24],[8,-2,8,-14,10,-17]],thumb:'M-10 13q-7-2-10-9c-1-4 2-6 5-3l7 5q3 4-2 7Z',thumbNail:[-17,4,-35]},
  grip:{palm:'M-7 24-11 12Q-14 2-10-9Q-7-14 0-13L9-10 11 11 7 24Z',fingers:[[8,-9,24,-13,16,-9],[9,-3,25,-7,17,-2],[9,3,23,0,16,4],[8,9,20,7,14,10]],thumb:'M-10 1q0-12 10-15l14 1c5 1 5 6 1 7L3-7q-1 10-9 11Z',thumbNail:[12,-10,0]},
  pinch:{palm:'M-7 25-11 14Q-14 7-11 0L-5-6 6-6Q12-2 12 7L9 17 7 25Z',fingers:[[-8,-1,-17,-26,-1,-29],[-3,-5,3,-14,5,-3],[3,-3,10,-10,10,1],[8,2,15,-3,13,8]],thumb:'M-10 14q-6-6-3-13L-3-12c3-4 7-1 5 2L-4 3q6 8-6 11Z',thumbNail:[-1,-10,-50]},
};
const names=['index','middle','ring','little'];
const normal=(a,b)=>{const x=b[0]-a[0],y=b[1]-a[1],length=Math.hypot(x,y);return [-y/length,x/length];};
const outline=(d,color,opacity=.4,width=.55)=>`<path d="${d}" fill="none" stroke="${color}" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linecap="round"/>`;

function finger(points,index,id,p){
  const [rx,ry,jx,jy,tx,ty]=points,r=[rx,ry],j=[jx,jy],t=[tx,ty],a=normal(r,j),b=normal(j,t),width=index===3?2.1:2.5;
  const offset=(v,n,sign)=>`${v[0]+n[0]*width*sign} ${v[1]+n[1]*width*sign}`;
  // Rounded fingertips use a short cap, independent of the length of each phalanx.
  const cap=`M${offset(r,a,1)}Q${offset(j,a,1)} ${offset(t,b,1)}A${width} ${width} 0 0 0 ${offset(t,b,-1)}Q${offset(j,a,-1)} ${offset(r,a,-1)}Z`;
  const angle=Math.atan2(ty-jy,tx-jx)*180/Math.PI+90;
  return `<path data-digit="${names[index]}" d="${cap}" fill="url(#${id}-palm)" stroke="${p.shadow}" stroke-opacity=".55" stroke-width=".65" stroke-linejoin="round"/>
    <ellipse cx="${tx-(tx-jx)*.09}" cy="${ty-(ty-jy)*.09}" rx="1.15" ry="1.7" transform="rotate(${angle} ${tx-(tx-jx)*.09} ${ty-(ty-jy)*.09})" fill="${p.light}" opacity=".36"/>
    ${outline(`M${jx+a[0]*1.1} ${jy+a[1]*1.1}l${-a[0]*2.2} ${-a[1]*2.2}`,p.shadow,.28,.45)}`;
}

export function sculptedHand(id,p,pose,transform){
  const rig=poses[pose];
  return `<g class="scholar-hand" data-hand="${pose}" transform="${transform}">
    ${rig.fingers.map((points,i)=>finger(points,i,id,p)).join('')}
    <path data-palm d="${rig.palm}" fill="url(#${id}-palm)" stroke="${p.shadow}" stroke-opacity=".5" stroke-width=".65"/>
    <path data-digit="thumb" d="${rig.thumb}" fill="url(#${id}-palm)" stroke="${p.shadow}" stroke-opacity=".6" stroke-width=".65" stroke-linejoin="round"/>
    <ellipse cx="${rig.thumbNail[0]}" cy="${rig.thumbNail[1]}" rx="1.6" ry="1.05" transform="rotate(${rig.thumbNail[2]} ${rig.thumbNail[0]} ${rig.thumbNail[1]})" fill="${p.light}" opacity=".36"/>
    ${outline('M-7 5q5 0 8 7m-7 3q6 3 12-1m-11 7h10',p.shadow,.28,.6)}
    ${outline('M-4 0q5-3 10 1',p.light,.23,.6)}
  </g>`;
}
