import { readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
const items=await readdir('public/games/items');
const catalog=[];
for(const id of items) {
 const {meta}=await import(pathToFileURL(resolve(`public/games/items/${id}/index.js`)));
 if(!['simulation','duel','party','record'].includes(meta.category))throw new Error(`${id}: 게임 카테고리를 지정해 주세요.`);
 catalog.push({id,title:meta.title,summary:meta.summary,mark:meta.mark,type:meta.type,category:meta.category});
}
await writeFile('public/catalog.json',JSON.stringify(catalog,null,2)+'\n');
async function check(dir) {
 for(const item of await readdir(dir,{withFileTypes:true})) {
  const path=`${dir}/${item.name}`;
  if(item.isDirectory())await check(path);
  else if(/\.[cm]?js$/.test(path)) {
   const result=spawnSync(process.execPath,['--check',path],{encoding:'utf8'});
   if(result.status)throw new Error(result.stderr);
  }
 }
}
for(const dir of ['public','server','api','scripts'])await check(dir);
console.log(`Build checked: ${catalog.length} games and simulations. No external dependencies.`);
