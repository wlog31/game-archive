import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { firebaseEnabled, firebaseStore } from './firebase-store.js';
let local;
async function sqlite() {
  if (local) return local;
  const { DatabaseSync } = await import('node:sqlite');
  const path = process.env.ARCADE_DB || resolve('.data/arcade.sqlite');
  mkdirSync(dirname(path), { recursive: true });
  local = new DatabaseSync(path);
  local.exec(`PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,nickname TEXT NOT NULL,nickname_key TEXT UNIQUE NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL,status TEXT NOT NULL,created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,expires_at TEXT NOT NULL,purpose TEXT NOT NULL DEFAULT 'login');
    CREATE TABLE IF NOT EXISTS matches(id TEXT PRIMARY KEY,game TEXT NOT NULL,mode TEXT NOT NULL,player1 TEXT NOT NULL,player2 TEXT,status TEXT NOT NULL,outcome TEXT,score REAL,created_at TEXT NOT NULL,finished_at TEXT,settings TEXT);
    CREATE TABLE IF NOT EXISTS rate_limits(id TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS presence(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,expires_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS invitations(id TEXT PRIMARY KEY,room_code TEXT NOT NULL,sender_id TEXT NOT NULL,recipient_id TEXT NOT NULL,status TEXT NOT NULL,expires_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY,state TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY,code TEXT UNIQUE NOT NULL,game TEXT NOT NULL,host_id TEXT NOT NULL,guest_id TEXT,names TEXT NOT NULL,options TEXT NOT NULL,avatars TEXT NOT NULL,host_ready INTEGER NOT NULL,guest_ready INTEGER NOT NULL,status TEXT NOT NULL,version INTEGER NOT NULL,state TEXT,match_id TEXT,created_at TEXT NOT NULL,updated_at TEXT NOT NULL,expires_at TEXT NOT NULL,deadline_at TEXT);
    CREATE INDEX IF NOT EXISTS rooms_host ON rooms(host_id);
    CREATE INDEX IF NOT EXISTS rooms_guest ON rooms(guest_id);`);
  if (!local.prepare('PRAGMA table_info(sessions)').all().some(column=>column.name==='purpose')) local.exec("ALTER TABLE sessions ADD COLUMN purpose TEXT NOT NULL DEFAULT 'login'");
  return local;
}
const tables = new Set(['users', 'sessions', 'matches', 'rate_limits', 'rooms','profiles','presence','invitations']);
function guard(table) { if (!tables.has(table)) throw new Error('Invalid table'); if(process.env.VERCEL&&!firebaseEnabled())throw Object.assign(new Error('Firebase 서버 환경 변수를 설정해 주세요.'),{status:503}); }
export const store = {
  async mutateProfile(id,change) {
    guard('profiles');
    if(firebaseEnabled())return firebaseStore.mutateProfile(id,change);
    const db=await sqlite();db.exec('BEGIN IMMEDIATE');
    try {
      const state=change(db.prepare('SELECT * FROM profiles WHERE id=?').get(id));
      db.prepare('INSERT INTO profiles(id,state) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET state=excluded.state').run(id,JSON.stringify(state));
      db.exec('COMMIT');return state;
    }catch(e){db.exec('ROLLBACK');throw e;}
  },
  async list(table, where = {}) {
    guard(table);
    if (firebaseEnabled()) return firebaseStore.list(table,where);
    const entries = Object.entries(where);
    const db = await sqlite();
    return db.prepare(`SELECT * FROM ${table}${entries.length ? ` WHERE ${entries.map(([k]) => `${k}=?`).join(' AND ')}` : ''}`).all(...entries.map(([, v]) => v));
  },
  async get(table, where) { return (await this.list(table, where))[0] || null; },
  async insert(table, row) {
    guard(table);
    if (firebaseEnabled()) return firebaseStore.insert(table,row);
    const db = await sqlite(), keys = Object.keys(row);
    try { db.prepare(`INSERT INTO ${table}(${keys.join(',')}) VALUES(${keys.map(() => '?').join(',')})`).run(...keys.map(k => row[k])); }
    catch (e) { if (String(e.message).includes('UNIQUE')) throw Object.assign(new Error('이미 사용 중인 닉네임입니다.'), { status: 409 }); throw e; }
    return row;
  },
  async update(table, where, row) {
    guard(table);
    if (firebaseEnabled()) return firebaseStore.update(table,where,row);
    const db = await sqlite(), keys = Object.keys(row), w = Object.keys(where);
    return db.prepare(`UPDATE ${table} SET ${keys.map(k => `${k}=?`).join(',')} WHERE ${w.map(k => `${k}=?`).join(' AND ')} RETURNING *`).all(...keys.map(k => row[k]), ...w.map(k => where[k]));
  },
  async remove(table, where) {
    guard(table);
    if (firebaseEnabled()) return firebaseStore.remove(table,where);
    const db = await sqlite(), keys = Object.keys(where);
    db.prepare(`DELETE FROM ${table} WHERE ${keys.map(k => `${k}=?`).join(' AND ')}`).run(...keys.map(k => where[k]));
  },
  // Room revision and its match record commit together, including across Vercel instances.
  async commitRoom(previous, next, match=null) {
    guard('rooms');
    if(firebaseEnabled())return firebaseStore.commitRoom(previous,next,match);
    const db=await sqlite();db.exec('BEGIN IMMEDIATE');
    try {
      const row=db.prepare('SELECT version FROM rooms WHERE id=?').get(previous.id);
      if(!row || row.version!==previous.version){db.exec('ROLLBACK');return false;}
      const keys=Object.keys(next).filter(k=>k!=='id');
      db.prepare(`UPDATE rooms SET ${keys.map(k=>`${k}=?`).join(',')} WHERE id=?`).run(...keys.map(k=>next[k]),previous.id);
      if(match){const cols=Object.keys(match);db.prepare(`INSERT INTO matches(${cols.join(',')}) VALUES(${cols.map(()=>'?').join(',')}) ON CONFLICT(id) DO UPDATE SET status=excluded.status,outcome=excluded.outcome,score=excluded.score,finished_at=excluded.finished_at,settings=excluded.settings WHERE matches.status='playing'`).run(...cols.map(k=>match[k]));}
      db.exec('COMMIT');return true;
    }catch(e){db.exec('ROLLBACK');throw e;}
  },
  async limit(id, maximum = 20) {
    guard('rate_limits');
    if(firebaseEnabled())return firebaseStore.limit(id,maximum);
    const db = await sqlite(), now = new Date().toISOString(), expiry = new Date(Date.now()+15*60*1000).toISOString();
    db.prepare('DELETE FROM rate_limits WHERE expires_at < ?').run(now);
    db.prepare('INSERT INTO rate_limits VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET count=count+1').run(id, expiry);
    return db.prepare('SELECT count FROM rate_limits WHERE id=?').get(id).count <= maximum;
  }
};
