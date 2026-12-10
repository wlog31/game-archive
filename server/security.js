import { randomBytes, scrypt as scryptCallback, timingSafeEqual, createHash, createHmac } from 'node:crypto';
import { promisify } from 'node:util';
const scrypt = promisify(scryptCallback);
export const token = () => randomBytes(32).toString('hex');
export const digest = value => createHash('sha256').update(value).digest('hex');
export async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  return `${salt}:${(await scrypt(password, salt, 64)).toString('hex')}`;
}
export async function verifyPassword(password, hash) {
  const [salt, key] = hash.split(':');
  const actual = await scrypt(password, salt, 64);
  const expected = Buffer.from(key, 'hex');
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
export function validateCredentials(nickname, password) {
  if (typeof nickname !== 'string' || !/^[\p{L}\p{N}_-]{2,12}$/u.test(nickname)) throw Object.assign(new Error('닉네임은 한글·영문·숫자·밑줄 2~12자입니다.'), { status: 400 });
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) throw Object.assign(new Error('비밀번호는 8~128자로 입력해 주세요.'), { status: 400 });
}
export const publicUser = u => ({ id: u.id, nickname: u.nickname, role: u.role, status: u.status, created_at: u.created_at });
export function rateKey(req, action) {
  // The platform overwrites x-vercel-forwarded-for; never trust arbitrary forwarded headers locally.
  const ip = process.env.VERCEL ? req.headers['x-vercel-forwarded-for'] : req.socket?.remoteAddress;
  return createHmac('sha256', process.env.SESSION_SECRET || 'local-development').update(`${ip || 'unknown'}:${action}`).digest('hex');
}
