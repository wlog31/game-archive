// Continuous scalp silhouettes overlap the face edge; tied hair grows from this cap.
const strand=(d,c,o=.35,w=.8)=>`<path d="${d}" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round"/>`;
export function nativeHair(key,id,wig){
  if(wig)return {back:'',front:''};
  let back='',front='',backDetail='',frontDetail='';
  if(key==='body-mint'){
    back='M125 88C110 89 103 101 103 120c0 23 8 35 24 38h67c17-3 25-18 23-39-1-16-8-28-22-31l-4 20 6 22-7 19h-61l-7-20 6-22Z';
    front='M124 90c-9 3-15 15-13 28 1 12 5 19 12 24 3-6 1-13-1-21-2-8 0-16 6-22Zm72-1c10 4 16 16 14 29-1 12-5 20-12 25-3-6-1-14 1-22 2-9 0-17-7-23Z';
    backDetail=strand('M108 113q1-14 11-20m-9 31q-2-14 4-22m94 11q-1-13-11-19m14 30q2-14-4-22','#fff2d9',.48,1);
    frontDetail=strand('M116 105q-4 13 3 27m84-28q4 14-3 27','#fff4dc',.5,.8);
  }else if(key==='body-peach'){
    back='M118 182c-26 4-45-8-44-29-16-14-18-31-4-45-8-24 5-43 24-48 6-24 26-34 46-27 19-18 42-14 54 0 24-6 42 7 44 26 24 6 33 27 23 45 14 17 9 36-6 47 0 22-20 34-45 31Z';
    front='M117 124c-11-19-10-42 7-57 20-18 51-18 70-2 18 15 18 38 10 59l-8-15-6-13-15 2-18-12-18 13-11 2-5 24Z';
    backDetail=Array.from({length:22},(_,i)=>{const a=i*Math.PI/11,x=160+Math.cos(a)*79,y=109+Math.sin(a)*69;return strand(`M${x-5} ${y+7}c-9-7-4-17 4-15 7 2 6 10 0 10`,'#a58469',.28,1);}).join('');
    frontDetail=strand('M124 87q0-14 13-16m10-8q11-7 18 0m13 0q16-1 19 14m-64 19q12-14 23-15','#bc9777',.22,.8);
  }else if(key==='body-lilac'){
    back='M113 170c-12-22-12-60 2-86 7-15 18-24 33-29-9-8-10-22 1-30 15-12 39-10 50 4 10 12 5 27-10 34 21 12 28 34 23 63l-9 48-17 8-61-3Z';
    // The braid has a continuous core rooted behind the left ear, rather than floating beads.
    back+='M123 144c-15 3-22 11-20 21q-5 8-1 17-5 9-1 18-5 9-1 18-5 9-1 18-4 11 3 22l16 2q6-10 2-20 7-9 2-18 7-9 1-18 7-9 1-18 7-9 0-18 6-14-1-24Z';
    front='M117 123c-12-24-8-47 14-59 24-14 51-7 65 11 10 13 12 28 5 47l-8-11-18-30c-10 19-26 28-48 30l-4 17Z';
    backDetail=strand('M150 44q6-15 25-14m-23 19q14-17 32-10m-25 14q14-12 28-9m-59 18q20-7 38 1','#b7ac96',.32,.75)+Array.from({length:8},(_,i)=>strand(`M105 ${164+i*12}q16 1 17 11m-17-1q14 1 16-10`,'#b9b09c',.28,.75)).join('')+'<path d="M103 258h17v6h-17Z" fill="#a48a58"/>';
    frontDetail=strand('M128 100q24-9 40-28m10 9q8 17 18 23m-61-10q15-9 23-19','#c0b39d',.27,.7);
  }else if(key==='body-sky'){
    back='M113 131c-6-17-6-34-2-45l-4-17 17 2-5-20 23 10 13-22 17 17 24-10-3 21 22 8-11 21q3 18-5 35l-14-20-52 1Z';
    front='M113 122c-7-13-7-28-2-38l-4-15 17 2-5-20 23 10 13-22 17 17 24-10-3 21 22 8-11 21-6 28-10-23-17 5-10-16-13 13-15-3-10 25Z';
    frontDetail=strand('M121 83q9-12 18-14m-7 25 17-15m4 0 4-23m10 29 17-19m-5 35 18-14','#e3b386',.4,.85);
  }else if(key==='body-umber'){
    back='M116 139c-15-22-16-46-2-65 17-23 48-28 75-17 24 9 33 31 28 54l-10 29-15-27-61-6Z';
    front='M116 124c-15-27-7-52 16-61 23-12 53-7 66 11 9 11 11 27 7 48l-13-22-24-16-27 10-17 7-1 24Z';
    frontDetail=strand('M125 87q14-19 40-18m-27 22q17-16 36-17m-22 12q16-9 31-5','#c1a486',.3,.8);
  }else{
    back='M113 182c-11-19-12-50-7-77 4-31 24-50 54-50 34-1 53 18 56 46l-3 83-26-8-57 10Z';
    front='M113 175c-10-24-10-52-5-76 6-25 24-42 51-42 33-2 53 19 54 49l-3 78-19-11 3-62-17-25c-15 19-32 29-51 28l-4 51Z';
    frontDetail='<path d="M164 63q2 24-28 40l-10 1q26-21 25-39Z" fill="#b7b4aa"/>'+strand('M177 74q24 24 21 63m-14-49q15 25 12 60m-70-32q-5 18-4 36','#d0c6b2',.25,.75);
  }
  const layer=(shape,details,name)=>`<g data-hair="${name}"><defs><clipPath id="${id}-hair-${name}"><path d="${shape}"/></clipPath></defs><path d="${shape}" fill="url(#${id}-hair)" stroke="#353536" stroke-opacity=".3" stroke-width=".65"/><g clip-path="url(#${id}-hair-${name})">${details}</g></g>`;
  return {back:layer(back,backDetail,'back'),front:layer(front,frontDetail,'front')};
}
