import { randomUUID } from 'node:crypto';
import { store } from '../server/store.js';
import { hashPassword, validateCredentials } from '../server/security.js';
const nickname=process.argv[2], password=process.env.ADMIN_PASSWORD;
if (!nickname || !password) {console.error('관리자 비밀번호를 ADMIN_PASSWORD 환경 변수로 지정한 뒤 npm run admin -- 닉네임 을 실행하세요.'); process.exit(1);}
validateCredentials(nickname,password);
if ((await store.list('users')).some(u=>u.role==='admin')) {console.error('관리자가 이미 있습니다. 기존 관리자 계정을 사용하세요.');process.exit(1);}
await store.insert('users',{id:randomUUID(),nickname,nickname_key:nickname.toLocaleLowerCase('en'),password_hash:await hashPassword(password),role:'admin',status:'approved',created_at:new Date().toISOString()});
console.log(`관리자 ${nickname} 생성 완료`);
