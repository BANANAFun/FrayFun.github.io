// node render.js <frames> <out.mp4> [channel]   channel: msedge | chrome | (none = bundled chromium)
const {chromium}=require('playwright-core');const http=require('http'),fs=require('fs'),path=require('path'),{spawn}=require('child_process');
let N=+process.argv[2]||0;const OUT=process.argv[3]||'bench.mp4',CH=process.argv[4];
const types={'.js':'text/javascript','.html':'text/html','.png':'image/png','.ttf':'font/ttf'};
const srv=http.createServer((q,s)=>{const f=path.join(__dirname,decodeURIComponent(q.url.split('?')[0]));if(!fs.existsSync(f)){s.writeHead(404);return s.end();}
 s.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});s.end(fs.readFileSync(f));}).listen(8123,async()=>{
 const opts={args:['--ignore-gpu-blocklist','--enable-gpu-rasterization','--use-angle='+(process.platform==='win32'?'d3d11':'swiftshader'),'--enable-unsafe-swiftshader']};
 if(CH)opts.channel=CH; else if(fs.existsSync('/opt/pw-browsers/chromium'))opts.executablePath=undefined;
 const b=await (CH?chromium.launch(opts):require('playwright').chromium.launch(opts));
 const p=await b.newPage({viewport:{width:1920,height:1080}});p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto('http://localhost:8123/web/index.html');await p.waitForFunction('window.ready',null,{timeout:120000});if(!N)N=await p.evaluate(()=>window.TOTAL_FRAMES);
 console.log('GPU:',await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2');const e=g.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'?';}));
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','medium','-crf','18','-profile:v','high','-r','30','-pix_fmt','yuv420p','-movflags','+faststart',OUT],{stdio:['pipe','inherit','inherit']});
 const t0=Date.now();const B=10;
 for(let f=0;f<N;f+=B){const urls=await p.evaluate(([s,n])=>{const o=[];for(let i=s;i<s+n;i++)o.push(frameJPEG(i));return o;},[f,Math.min(B,N-f)]);
  for(const u of urls){const buf=Buffer.from(u.slice(u.indexOf(',')+1),'base64');if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
  if(f%100===0)process.stdout.write(`\r${f}/${N}`);}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));const dt=(Date.now()-t0)/1000;
 console.log(`\n${N} кадров за ${dt.toFixed(1)} с = ${(dt/N*1000).toFixed(0)} мс/кадр; 20000 кадров ≈ ${(dt/N*20000/60).toFixed(0)} мин`);
 await b.close();srv.close();});
