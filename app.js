// SPDX-License-Identifier: GPL-3.0-or-later
const $=id=>document.getElementById(id);
const c=$('stage'),g=c.getContext('2d'),a=$('audio'),v=$('video');
let result,audioURL,videoURL,recording=false,busy=false,mode='idle',start=0,frame=0,originalMP3=null;
function status(s){$('status').textContent=s;}
function buttons(){for(const id of ['wav','mp3','preview','export'])$(id).disabled=busy||!result||recording;$('generate').disabled=busy||recording;$('upload').disabled=recording;$('audioImport').disabled=busy||recording;$('studioPassword').disabled=busy||recording;$('stop').disabled=mode==='idle'&&!recording;for(const id of ['character','position','size'])$(id).disabled=recording;}
for(const id of ['size'])$(id).oninput=()=>{$(id+'Out').value=$(id).value;draw(currentTime());};
$('sample').onclick=()=>{$('script').value="I've used Agar.io as an example to demonstrate the installation process. You can follow the same steps with any compatible IPA file. Always download IPA files from trusted sources. Avoid harmful files from unknown websites. If you found this tutorial helpful, don't forget to like the video and subscribe to the channel.";};
for(const id of ['character','position'])$(id).onchange=()=>draw(currentTime());
function download(blob,name){let u=URL.createObjectURL(blob),el=document.createElement('a');el.href=u;el.download=name;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
function wav(){let samples=result.samples,rate=result.sampleRate,buf=new ArrayBuffer(44+samples.length*2),d=new DataView(buf);function str(p,s){for(let i=0;i<s.length;i++)d.setUint8(p+i,s.charCodeAt(i));}str(0,'RIFF');d.setUint32(4,36+samples.length*2,true);str(8,'WAVE');str(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);str(36,'data');d.setUint32(40,samples.length*2,true);for(let i=0;i<samples.length;i++)d.setInt16(44+i*2,samples[i],true);return new Blob([buf],{type:'audio/wav'});}
function amplitude(t){if(!result||t<0||t>=result.duration)return 0;let i=Math.floor(t*result.sampleRate),n=Math.floor(result.sampleRate*.045),sum=0,count=0;for(let k=i;k<Math.min(i+n,result.samples.length);k+=4){let x=result.samples[k]/32768;sum+=x*x;count++;}return Math.min(1,Math.sqrt(sum/Math.max(1,count))*8);}
const sprite=new Image();
sprite.onload=()=>draw(currentTime());
sprite.onerror=()=>status('Karakter görselleri yüklenemedi.');
sprite.src=window.HB_CHARACTER_SPRITE;
function head(cx,cy,size,t,amp){
 if(!sprite.complete||!sprite.naturalWidth)return;
 const second=$('character').value==='portrait2',sx=second?144:0;
 const bob=mode==='idle'?0:Math.sin(t*11)*amp*size*.015;
 g.save();g.translate(cx,cy-bob);
 g.beginPath();g.arc(0,0,size/2,0,Math.PI*2);g.clip();
 g.drawImage(sprite,sx,0,144,144,-size/2,-size/2,size,size);
 // Audio-reactive mouth overlay anchored to the mouth in each original portrait.
 const mx=(second?.485:.362)-.5,my=(second?.708:.541)-.5;
 if(amp>.09){
   g.save();g.translate(mx*size,my*size);g.rotate(second?0:.34);
   const open=Math.max(.002,amp*.035);
   g.beginPath();g.ellipse(0,0,size*(second?.034:.027),size*open,0,0,Math.PI*2);g.fillStyle='#6a373b';g.fill();
   if(amp>.28){g.beginPath();g.ellipse(0,size*open*.4,size*.015,size*open*.42,0,0,Math.PI*2);g.fillStyle='#d58c8c';g.fill();}
   g.restore();
 }
 g.restore();
}
function currentTime(){return mode==='timeline'?Math.max(0,performance.now()/1000-start):a.currentTime||0;}
function total(){return Math.max(result?.duration||0,videoURL&&Number.isFinite(v.duration)?v.duration:0);}
function draw(t=0){
 let W=c.width,H=c.height;let grad=g.createLinearGradient(0,0,W,H);grad.addColorStop(0,'#eafaf5');grad.addColorStop(1,'#bcefe5');g.fillStyle=grad;g.fillRect(0,0,W,H);
 if(videoURL&&v.readyState>=2){let scale=Math.min(W/v.videoWidth,H/v.videoHeight);let w=v.videoWidth*scale,h=v.videoHeight*scale;g.fillStyle='#111';g.fillRect(0,0,W,H);g.drawImage(v,(W-w)/2,(H-h)/2,w,h);}
 let sz=H*Number($('size').value)/100,position=$('position').value,x=position==='left'?sz*.55+18:position==='right'?W-sz*.55-18:W/2;
 head(x,H-sz*.53-12,sz,t,mode==='idle'?0:amplitude(t));

}
function tick(){frame=requestAnimationFrame(tick);let t=currentTime();draw(t);if(mode==='timeline'&&t>=total()){stop();}if(recording)$('recordProgress').value=Math.min(1,t/Math.max(.1,total()));}
function stop(){if(recording){finishRecording?.();return;}a.pause();v.pause();mode='idle';cancelAnimationFrame(frame);draw();buttons();}
$('stop').onclick=stop;
$('upload').onchange=()=>{stop();if(videoURL)URL.revokeObjectURL(videoURL);videoURL=null;v.removeAttribute('src');let file=$('upload').files[0];if(file){videoURL=URL.createObjectURL(file);v.src=videoURL;}else{v.load();c.width=1280;c.height=720;draw();}};
v.onloadeddata=()=>{let scale=Math.min(1,1280/Math.max(v.videoWidth,v.videoHeight));c.width=Math.max(2,Math.floor(v.videoWidth*scale/2)*2);c.height=Math.max(2,Math.floor(v.videoHeight*scale/2)*2);c.style.aspectRatio=c.width+'/'+c.height;draw();};
v.onerror=()=>status('Seçilen video bu tarayıcıda açılamıyor.');
async function acceptAudio(bytes,description,mp3=null){const ac=new (window.AudioContext||window.webkitAudioContext)();try{const buf=await ac.decodeAudioData(bytes);if(!buf.length)throw Error('Ses dosyası boş.');const pcm=new Int16Array(buf.length);for(let ch=0;ch<buf.numberOfChannels;ch++){const data=buf.getChannelData(ch);for(let i=0;i<data.length;i++){let x=Math.max(-1,Math.min(1,data[i]));pcm[i]+=Math.round(x*32767/buf.numberOfChannels);}}result={samples:pcm,sampleRate:buf.sampleRate,duration:buf.duration,events:[]};originalMP3=mp3;if(audioURL)URL.revokeObjectURL(audioURL);audioURL=URL.createObjectURL(wav());a.src=audioURL;a.hidden=false;status(description+' · '+buf.duration.toFixed(1)+' saniye');draw();}finally{await ac.close();}}
$('audioImport').onchange=async()=>{if(busy||recording)return;const f=$('audioImport').files[0];if(!f)return;stop();busy=true;buttons();try{await acceptAudio(await f.arrayBuffer(),'Ses içe aktarıldı',f.type==='audio/mpeg'||/\.mp3$/i.test(f.name)?f:null);}catch(e){status('Ses içe aktarılamadı: '+e.message);}finally{busy=false;buttons();$('audioImport').value='';}};
$('generate').onclick=async()=>{
 if(busy||recording)return;
 const text=$('script').value.trim(),password=$('studioPassword').value;
 if(!text||text.length>2000)return status('Her seferinde 1–2000 karakter İngilizce metin gir.');
 if(!password)return status('Stüdyo erişim şifreni gir.');
 if(location.hostname!=='harambro5.com')return status('Fish Audio yalnızca Harambro üzerindeki stüdyoda kullanılabilir.');
 stop();busy=true;buttons();
 try{status('Anime kız sesi oluşturuluyor…');
 const res=await fetch('/anime-tts/api/fish',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Password':password},body:JSON.stringify({text})});
 if(!res.ok){const e=await res.json().catch(()=>({}));throw Error(e.error||('İstek başarısız: '+res.status));}
 const blob=await res.blob();await acceptAudio(await blob.arrayBuffer(),'Anime Girl · Fish Audio',blob);
 }catch(e){status('Fish Audio: '+e.message);}finally{busy=false;buttons();}
};
a.onplay=()=>{if(recording||mode==='timeline')return;mode='audio';cancelAnimationFrame(frame);tick();buttons();};a.onpause=()=>{if(mode==='audio')stop();};a.onended=()=>{if(mode==='audio')stop();};
$('preview').onclick=async()=>{stop();mode='timeline';a.currentTime=0;if(videoURL)v.currentTime=0;start=performance.now()/1000;try{await Promise.all([a.play(),videoURL?v.play():Promise.resolve()]);tick();buttons();}catch(e){stop();status('Oynatma başarısız: '+e.message);}};
$('wav').onclick=()=>download(wav(),'anime-voice.wav');
$('mp3').onclick=async()=>{if(originalMP3){download(originalMP3,'anime-voice.mp3');return;}busy=true;buttons();try{status('MP3 hazırlanıyor…');const lib=await import('https://cdn.jsdelivr.net/npm/wasm-media-encoders@0.7.0/+esm');const enc=await lib.createMp3Encoder();enc.configure({sampleRate:result.sampleRate,channels:1,bitrate:64});const pcm=Float32Array.from(result.samples,x=>x/32768),parts=[];for(let i=0;i<pcm.length;i+=16384){parts.push(enc.encode([pcm.subarray(i,i+16384)]).slice());}parts.push(enc.finalize().slice());download(new Blob(parts,{type:'audio/mpeg'}),'anime-voice.mp3');status('MP3 hazır.');}catch(e){status('MP3 oluşturulamadı: '+e.message+' · WAV olarak indirebilirsin.');}finally{busy=false;buttons();}};
let finishRecording;
$('export').onclick=async()=>{if(recording||busy||!result)return;stop();if(!c.captureStream||!window.MediaRecorder)return status('Bu tarayıcı video dışa aktarmayı desteklemiyor.');let mime=['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!mime)return status('Desteklenen video kodlayıcı bulunamadı.');let ac,stream,rec,source,raf,timer,parts=[],cancelled=false,finished=false;recording=true;buttons();$('recordProgress').hidden=false;$('recordProgress').value=0;
 const cleanup=()=>{cancelAnimationFrame(raf);clearTimeout(timer);try{source?.stop();}catch{}v.pause();stream?.getTracks().forEach(t=>t.stop());ac?.close().catch(()=>{});recording=false;mode='idle';finishRecording=null;$('recordProgress').hidden=true;buttons();draw();};
 try{ac=new (window.AudioContext||window.webkitAudioContext)();await ac.resume();let buf=ac.createBuffer(1,result.samples.length,result.sampleRate);buf.copyToChannel(Float32Array.from(result.samples,x=>x/32768),0);source=ac.createBufferSource();source.buffer=buf;let dest=ac.createMediaStreamDestination();source.connect(dest);stream=c.captureStream(30);for(let tr of dest.stream.getAudioTracks())stream.addTrack(tr);rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:3500000});rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};rec.onerror=e=>{cancelled=true;status('Kayıt başarısız: '+(e.error?.message||'kodlayıcı hatası'));cleanup();};rec.onstop=()=>{if(!cancelled&&parts.length){const type=rec.mimeType||mime;download(new Blob(parts,{type}),type.includes('mp4')?'anime-video.mp4':'anime-video.webm');status('Video dışa aktarıldı.');}cleanup();};finishRecording=()=>{if(finished)return;finished=true;cancelled=true;status('Video dışa aktarma iptal edildi.');if(rec.state!=='inactive')rec.stop();else cleanup();};if(videoURL){v.currentTime=0;await v.play();}mode='timeline';start=performance.now()/1000;draw(0);rec.start(500);source.start();let duration=total();let render=()=>{let t=Math.min(duration,Math.max(0,performance.now()/1000-start));draw(t);$('recordProgress').value=t/duration;if(t<duration&&!finished)raf=requestAnimationFrame(render);};render();timer=setTimeout(()=>{if(!finished){finished=true;if(rec.state!=='inactive')rec.stop();}},duration*1000);status('Video dışa aktarılıyor. Bu sekmeyi açık tut.');}catch(e){cancelled=true;status('Video dışa aktarılamadı: '+e.message);if(rec&&rec.state!=='inactive')rec.stop();else cleanup();}};
draw();buttons();
