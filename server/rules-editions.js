import {store} from './store.js';

// Retire only incompatible live boards. Completed records, inventories and accounts stay intact.
export async function retireLegacyRoom(room){
  if(!['splendor','cant-stop'].includes(room.game)||room.status!=='playing'||!room.state)return room;
  const state=JSON.parse(room.state),game=room.game==='splendor'?state.game:state.data;
  if(game?.rulesVersion===2)return room;
  const now=new Date().toISOString(),next={...room,status:'closed',deadline_at:null,version:room.version+1,updated_at:now};
  const previous=room.match_id?await store.get('matches',{id:room.match_id}):null;
  const match=previous?.status==='playing'?{...previous,status:'abandoned',finished_at:now}:null;
  if(!await store.commitRoom(room,next,match))throw Object.assign(new Error('방 상태가 바뀌었습니다. 다시 확인해 주세요.'),{status:409});
  return next;
}
