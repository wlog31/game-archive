import {readdirSync,existsSync,readFileSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {homedir} from 'node:os';
import {spawnSync} from 'node:child_process';
const cache=join(homedir(),'AppData/Local/npm-cache/_npx');
const candidates=readdirSync(cache).map(dir=>join(cache,dir,'node_modules/vercel/package.json')).filter(existsSync);
if(!candidates.length)throw new Error('Run npx -y vercel@latest whoami first');
const manifest=candidates.sort((a,b)=>JSON.parse(readFileSync(b)).version.localeCompare(JSON.parse(readFileSync(a)).version,undefined,{numeric:true}))[0];
const pkg=JSON.parse(readFileSync(manifest));
const cli=resolve(dirname(manifest),typeof pkg.bin==='string'?pkg.bin:pkg.bin.vercel);
for(const name of ['FIREBASE_DATABASE_URL','FIREBASE_SERVICE_ACCOUNT_JSON','FIREBASE_NAMESPACE','SESSION_SECRET']) {
 if(!process.env[name])throw new Error(`Missing ${name}`);
 const result=spawnSync(process.execPath,[cli,'env','add',name,'--environment','production','--sensitive','--yes','--force'],{input:process.env[name],encoding:'utf8',windowsHide:true});
 if(result.status!==0)throw new Error(`Could not set ${name}. Check Vercel project access.`);
 console.log(`Production secret configured: ${name}`);
}
