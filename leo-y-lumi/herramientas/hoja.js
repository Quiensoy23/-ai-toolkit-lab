// Hoja de contacto de fotogramas para revisar un episodio.
// uso: node herramientas/hoja.js /ruta/absoluta/epN.html salida.png 0.6 2.0 4.0 ...
const {chromium}=require('playwright');const fs=require('fs');const {execSync}=require('child_process');
(async()=>{const [,,file,out,...ts]=process.argv;const b=await chromium.launch();const p=await b.newPage({viewport:{width:540,height:960}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('file://'+file+'?export=1');await p.waitForTimeout(800);if(errs.length){console.log(errs);process.exit(1)}await p.waitForFunction(()=>window.__ep);await p.evaluate(()=>document.fonts.ready);
const dir=out+'_f';fs.mkdirSync(dir,{recursive:true});const fl=[];
for(const t of ts){const d=await p.evaluate(t=>__ep.frame(+t,.85),t);const f=`${dir}/${t}.jpg`;fs.writeFileSync(f,Buffer.from(d.split(',')[1],'base64'));fl.push(f)}
await b.close();
execSync(`python3 -c "
import sys;from PIL import Image,ImageDraw
fs=sys.argv[1:];n=len(fs);c=min(6,n);r=(n+c-1)//c;W,H=360,640
M=Image.new('RGB',(c*W,r*(H+24)),'#222');d=ImageDraw.Draw(M)
for i,f in enumerate(fs):
  im=Image.open(f).resize((W,H));M.paste(im,((i%c)*W,(i//c)*(H+24)+24));d.text(((i%c)*W+6,(i//c)*(H+24)+5),f.split('/')[-1][:-4],fill='white')
M.save('${out}')" ${fl.join(' ')}`);
console.log('errors:',errs.length?errs:'none')})();
