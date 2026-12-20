// Original research economy. No commercial card tables are used.
const types=[
  {kind:'solar',label:'집광',names:['새벽 집광기','펄스 집광기','쌍둥이 집광기','코로나 집광기'],cost:[0,1,1],production:[1,0,0]},
  {kind:'sensor',label:'관측',names:['별무리 센서','분광 관측기','중력파 센서','심우주 관측기'],cost:[2,0,1],production:[0,1,0]},
  {kind:'fabricator',label:'제작',names:['운석 정제기','미세 조립기','궤도 제작기','성운 합성기'],cost:[1,1,0],production:[0,0,1]}
];
export const EQUIPMENT=types.flatMap((t,k)=>t.names.map((name,i)=>({id:'lab-'+k+'-'+i,name,kind:t.kind,label:t.label,cost:t.cost.map((n,j)=>n+(i>1&&j===(k+1)%3?1:0)),production:t.production.map(n=>n*(i>1?2:1))})));
for(let i=0;i<3;i++)for(let j=0;j<2;j++){
  const to=(i+1+j)%3,from=[0,0,0],out=[0,0,0];from[i]=2;out[to]=3;
  EQUIPMENT.push({id:'converter-'+i+'-'+j,name:['광자','정보','물질'][i]+' 변환기 '+(j+1),kind:'converter',label:'변환',cost:[1,1,1],conversion:{from,to:out}});
}
export const PROJECTS=Array.from({length:24},(_,i)=>{
  const focus=i%3,depth=Math.floor(i/6),cost=[1,1,1];cost[focus]+=1+depth;cost[(focus+1)%3]+=i%2;
  const names=['소행성 지도','변광성 기록','성운 분석','궤도 예측','외계행성 탐색','은하 신호'];
  return {id:'research-'+i,name:names[i%6]+' '+(depth+1),cost,points:3+depth+(i%2),synergy:[types[focus].kind,i%2?'converter':types[(focus+1)%3].kind]};
});
