import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { handler } from './handler.js';
const root=resolve('public');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon','.webmanifest':'application/manifest+json','.json':'application/json'};
const server=createServer(async(req,res)=>{
  if (req.url.startsWith('/api/')) return handler(req,res);
  try {
    const path=resolve(root,`.${decodeURIComponent(new URL(req.url,'http://localhost').pathname) === '/' ? '/index.html' : decodeURIComponent(new URL(req.url,'http://localhost').pathname)}`);
    if (!path.startsWith(root+sep)) {res.writeHead(403).end();return;}
    res.setHeader('Content-Type',mime[extname(path)] || 'application/octet-stream');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.end(await readFile(path));
  } catch {res.writeHead(404).end('Not found');}
});
server.listen(Number(process.env.PORT || 3000),'127.0.0.1',()=>console.log(`Local: http://localhost:${process.env.PORT || 3000}`));
