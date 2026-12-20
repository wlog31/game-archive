import {store} from './store.js';
import {avatarItems,defaultAvatar,starterItems,normalizeAvatar} from '../public/avatar.js';
const fail=(status,message)=>{throw Object.assign(new Error(message),{status});};
const aiGames=new Set(['black-white','ultimate-ttt','dots-boxes','cant-stop','graph-territory','hidden-square','battleship']);
export function matchReward(match,userId) {
  if(match.status!=='finished')return 0;
  let settings;try{settings=JSON.parse(match.settings||'{}')||{};}catch{return 0;}
  if(match.game==='traitor')return settings.online&&settings.rewardWinners?.includes(userId)?30:0;
  if(match.game==='splendor')return settings.online&&settings.results?.some(r=>r.id===userId&&r.outcome==='win')?30:0;
  if(match.mode==='duel'&&settings.online&&match.player2&&match.player1!==match.player2)
    return (match.player1===userId&&match.outcome==='win'||match.player2===userId&&match.outcome==='loss')?30:0;
  if(match.mode!=='ai'||match.player1!==userId||match.outcome!=='win'||!aiGames.has(match.game))return 0;
  const levelKey=['cant-stop','graph-territory'].includes(match.game)?'type1':'level';
  const level=Array.isArray(settings)?settings.find(s=>s?.key===levelKey)?.value:null;
  return level==='normal'?20:level==='hard'?30:0;
}
// Existing inventories receive the new free empty slots without losing purchases or spend.
const profileState=row=>{
  const saved=row?JSON.parse(row.state):{spent:0,equipped:{...defaultAvatar}};
  return {...saved,owned:[...new Set([...starterItems,...(saved.owned||[])])],equipped:normalizeAvatar(saved.equipped)};
};
export async function equippedAvatar(id) {return normalizeAvatar(profileState(await store.get('profiles',{id})).equipped);}
export async function profileAvatars(ids,rows=null) {
  if(rows){const profiles=new Map(rows.map(row=>[row.id,row]));return ids.map(id=>id?normalizeAvatar(profileState(profiles.get(id)).equipped):null);}
  return Promise.all(ids.map(id=>id?equippedAvatar(id):null));
}
export async function economy(user,input=null) {
  const records=await store.list('matches');
  const earned=records.reduce((sum,m)=>sum+matchReward(m,user.id),0);
  let state;
  if(input){
    if(user.role==='broadcast')fail(403,'중계 전용 계정은 상점을 사용할 수 없습니다.');
    state=await store.mutateProfile(user.id,row=>{
      const next=profileState(row);
      if(input.type==='buy') {
        const item=avatarItems.find(i=>i.id===input.itemId);
        if(!item)fail(400,'아이템을 찾을 수 없습니다.');
        if(next.owned.includes(item.id))return next;
        if(earned-next.spent<item.price)fail(409,'코인이 부족합니다. 대결에서 승리해 코인을 모아 보세요.');
        next.spent+=item.price;next.owned.push(item.id);
      } else if(input.type==='equip') {
        const item=avatarItems.find(i=>i.id===input.itemId);
        if(!item||!next.owned.includes(item.id))fail(400,'보유한 아이템만 장착할 수 있습니다.');
        next.equipped={...normalizeAvatar(next.equipped),[item.slot]:item.id};
      } else fail(400,'지원하지 않는 상점 동작입니다.');
      return next;
    });
  } else state=profileState(await store.get('profiles',{id:user.id}));
  return {coins:earned-state.spent,earned,spent:state.spent,owned:state.owned,equipped:normalizeAvatar(state.equipped)};
}
