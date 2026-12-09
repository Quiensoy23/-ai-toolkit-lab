// Exporta un episodio a MP4 vertical 1080x1920, 30 fps, con audio sintetizado.
// uso: node exportar.js ep1.html [salida.mp4]
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const {spawn}=require('child_process');
(async()=>{
 const src=path.resolve(process.argv[2]),out=path.resolve(process.argv[3]||src.replace(/\.html$/,'.mp4')),FPS=30,t0=Date.now();
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:540,height:960}});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto('file://'+src+'?export=1');await p.waitForFunction(()=>window.__ep);await p.evaluate(()=>document.fonts.ready);
 const END=await p.evaluate(()=>__ep.END);
 // 1) audio: render offline -> WAV
 const wav=out.replace(/\.mp4$/,'.wav');fs.writeFileSync(wav,Buffer.from(await p.evaluate(()=>__ep.wav()),'base64'));
 const tA=Date.now();
 // 2) video: cada fotograma como JPEG directo a ffmpeg
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',String(FPS),'-i','-','-i',wav,
  '-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-r',String(FPS),'-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',out]);
 ff.stderr.on('data',d=>process.stderr.write(d));const done=new Promise(r=>ff.on('close',r));
 const N=Math.round(END*FPS),B=6;
 for(let i=0;i<N;i+=B){const ts=[];for(let j=i;j<min(N,i+B);j++)ts.push(j/FPS);
  const fr=await p.evaluate(ts=>ts.map(t=>__ep.frame(t,.94)),ts);
  for(const d of fr){if(!ff.stdin.write(Buffer.from(d.slice(d.indexOf(',')+1),'base64')))await new Promise(r=>ff.stdin.once('drain',r))}
  if(i%300===0)process.stdout.write(`\r${path.basename(src)}: ${i}/${N} fotogramas`)}
 ff.stdin.end();const code=await done;await b.close();fs.unlinkSync(wav);
 const tot=(Date.now()-t0)/1000;
 console.log(`\n${path.basename(out)}: ${N} fotogramas, ${END}s, audio ${((tA-t0)/1000).toFixed(1)}s, total ${tot.toFixed(1)}s, ffmpeg=${code}, errores JS: ${errs.length?errs.join(' | '):'ninguno'}`);
})();
function min(a,b){return a<b?a:b}
