// Headless Chrome + WebGL2 path tracer. Used only to bake avatar images; the site never runs it.
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const chrome=process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
// Runs inside the page: accumulate path-traced samples, tone map, return an image with alpha.
async function pageRender({source,width,height,samples,quality,type}){
  const started=performance.now();
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const gl=canvas.getContext('webgl2',{antialias:false});
  if(!gl||!gl.getExtension('EXT_color_buffer_float')||!gl.getExtension('EXT_float_blend'))throw new Error('WebGL2 float rendering is unavailable');
  const compile=(kind,text)=>{const s=gl.createShader(kind);gl.shaderSource(s,text);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;};
  const program=gl.createProgram();
  gl.attachShader(program,compile(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}'));
  gl.attachShader(program,compile(gl.FRAGMENT_SHADER,source));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
  const compiled=performance.now();gl.useProgram(program);
  // Cache the scene's distance field once for shadows and bounced light.
  const at=name=>gl.getUniformLocation(program,name),size=[176,220,160],volume=gl.createTexture(),slice=gl.createFramebuffer();
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_3D,volume);gl.texStorage3D(gl.TEXTURE_3D,1,gl.R16F,...size);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_3D,k,v);
  const blank=gl.createTexture();gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_3D,blank);gl.texStorage3D(gl.TEXTURE_3D,1,gl.R16F,1,1,1);
  gl.uniform1i(at('uField'),2);gl.bindFramebuffer(gl.FRAMEBUFFER,slice);gl.viewport(0,0,size[0],size[1]);gl.uniform2f(at('uRes'),size[0],size[1]);
  for(let z=0;z<size[2];z++){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,volume,0,z);gl.uniform1f(at('uSlice'),(z+.5)/size[2]);gl.drawArrays(gl.TRIANGLES,0,3);if(z%8===7)gl.finish();}
  gl.uniform1f(at('uSlice'),-1);gl.uniform1i(at('uField'),1);gl.activeTexture(gl.TEXTURE0);
  const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,width,height,0,gl.RGBA,gl.FLOAT,null);
  const target=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,target);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0);
  gl.viewport(0,0,width,height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.enable(gl.SCISSOR_TEST);
  gl.uniform2f(gl.getUniformLocation(program,'uRes'),width,height);
  const frame=gl.getUniformLocation(program,'uFrame'),one=new Float32Array(4),tile=80;let tiles=[];
  for(let y=0;y<height;y+=tile)for(let x=0;x<width;x+=tile)tiles.push([x,y]);
  for(let s=0;s<samples;s++){gl.uniform1i(frame,s);
    for(const [x,y] of tiles){gl.scissor(x,y,tile,tile);gl.drawArrays(gl.TRIANGLES,0,3);}
    gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,one);
    // After a few samples, tiles that contain only background need no more work.
    if(s===7){const seen=new Float32Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.FLOAT,seen);tiles=tiles.filter(([x,y])=>{for(let v=Math.max(0,y-1);v<Math.min(height,y+tile+1);v++)for(let u=Math.max(0,x-1);u<Math.min(width,x+tile+1);u++)if(seen[(v*width+u)*4+3]>0)return true;return false;});}
    if(gl.isContextLost())throw new Error('GPU context lost');
  }
  const data=new Float32Array(width*height*4);gl.readPixels(0,0,width,height,gl.RGBA,gl.FLOAT,data);
  const image=new ImageData(width,height);
  const curve=v=>{v=Math.max(0,v);v=v*(1+v*.09)/(1+v*.34);v=Math.min(1,v);return v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055;};
  let x0=width,y0=height,x1=0,y1=0;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4,j=((height-1-y)*width+x)*4,a=data[i+3];if(!(a>0))continue;
    for(let c=0;c<3;c++)image.data[j+c]=Math.round(255*curve(data[i+c]/a));
    image.data[j+3]=Math.round(255*Math.min(1,a/samples));
    if(image.data[j+3]>2){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,height-1-y);y1=Math.max(y1,height-1-y);}
  }
  const out=document.createElement('canvas');out.width=width;out.height=height;out.getContext('2d').putImageData(image,0,0);
  const url=out.toDataURL(type||'image/webp',quality);
  return {url,bounds:[x0,y0,x1,y1],info:[gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||gl.RENDERER),Math.round(compiled-started),Math.round(performance.now()-compiled)]};
}
export async function openRenderer(){
  const profile=mkdtempSync(join(tmpdir(),'avatar3d-'));
  const child=spawn(chrome,['--headless=new','--remote-debugging-port=0',`--user-data-dir=${profile}`,'--use-angle=metal','--ignore-gpu-blocklist','--disable-gpu-watchdog','--disable-gpu-process-crash-limit','--no-first-run','about:blank'],{stdio:['ignore','ignore','pipe']});
  const browser=await new Promise((ok,no)=>{let log='';child.stderr.on('data',d=>{log+=d;const m=log.match(/ws:\/\/([^/]+)\//);if(m)ok(m[1]);});child.on('exit',()=>no(new Error(log)));});
  let pages=[];while(!pages.length)pages=(await (await fetch(`http://${browser}/json`)).json()).filter(t=>t.type==='page');
  const socket=new WebSocket(pages[0].webSocketDebuggerUrl);await new Promise(ok=>socket.onopen=ok);
  let serial=0;const waiting=new Map();
  socket.onmessage=({data})=>{const m=JSON.parse(data);waiting.get(m.id)?.(m);waiting.delete(m.id);};
  const send=(method,params)=>new Promise(ok=>{waiting.set(++serial,ok);socket.send(JSON.stringify({id:serial,method,params}));});
  return {
    async render(job){
      let timer;const stalled=new Promise((_,no)=>{timer=setTimeout(()=>{child.kill('SIGKILL');no(new Error('GPU render stalled'));},job.timeout||300000);});
      const {result}=await Promise.race([stalled,send('Page.navigate',{url:'about:blank'}).then(()=>new Promise(ok=>setTimeout(ok,150))).then(()=>send('Runtime.evaluate',{expression:`(${pageRender})(${JSON.stringify(job)})`,awaitPromise:true,returnByValue:true}))]).finally(()=>clearTimeout(timer));
      if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
      const {url,bounds,info}=result.result.value;return {bytes:Buffer.from(url.slice(url.indexOf(',')+1),'base64'),bounds,info};
    },
    async close(){if(child.exitCode===null&&child.signalCode===null){const ended=new Promise(ok=>child.once('exit',ok));child.kill();await ended;}try{rmSync(profile,{recursive:true,force:true,maxRetries:5});}catch{}},
  };
}
