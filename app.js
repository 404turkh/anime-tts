// SPDX-License-Identifier: GPL-3.0-or-later
const $=id=>document.getElementById(id);
const c=$('stage'),g=c.getContext('2d'),a=$('audio'),v=$('video');
let result,audioURL,videoURL,recording=false,busy=false,mode='idle',start=0,frame=0,originalMP3=null;
function status(s){$('status').textContent=s;}
function buttons(){for(const id of ['wav','mp3','preview','export'])$(id).disabled=busy||!result||recording;$('generate').disabled=busy||recording;$('upload').disabled=recording;$('audioImport').disabled=busy||recording;$('studioPassword').disabled=busy||recording;$('stop').disabled=mode==='idle'&&!recording;for(const id of ['character','position','size','emotion','motion','mouth','blink','bounce','tilt','mirror','effects','offsetX','offsetY'])$(id).disabled=recording;}
for(const id of ['size','motion','mouth','offsetX','offsetY'])$(id).oninput=()=>{$(id+'Out').value=$(id).value;draw(currentTime());};
$('sample').onclick=()=>{$('script').value="I've used Agar.io as an example to demonstrate the installation process. You can follow the same steps with any compatible IPA file. Always download IPA files from trusted sources. Avoid harmful files from unknown websites. If you found this tutorial helpful, don't forget to like the video and subscribe to the channel.";};
for(const id of ['character','position','emotion','blink','bounce','tilt','mirror','effects'])$(id).onchange=()=>draw(currentTime());
function download(blob,name){let u=URL.createObjectURL(blob),el=document.createElement('a');el.href=u;el.download=name;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
function wav(){let samples=result.samples,rate=result.sampleRate,buf=new ArrayBuffer(44+samples.length*2),d=new DataView(buf);function str(p,s){for(let i=0;i<s.length;i++)d.setUint8(p+i,s.charCodeAt(i));}str(0,'RIFF');d.setUint32(4,36+samples.length*2,true);str(8,'WAVE');str(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);str(36,'data');d.setUint32(40,samples.length*2,true);for(let i=0;i<samples.length;i++)d.setInt16(44+i*2,samples[i],true);return new Blob([buf],{type:'audio/wav'});}
function amplitude(t){if(!result||t<0||t>=result.duration)return 0;let i=Math.floor(t*result.sampleRate),n=Math.floor(result.sampleRate*.045),sum=0,count=0;for(let k=i;k<Math.min(i+n,result.samples.length);k+=4){let x=result.samples[k]/32768;sum+=x*x;count++;}return Math.min(1,Math.sqrt(sum/Math.max(1,count))*8);}
function ellipse(x,y,rx,ry,fill,stroke='#392a4d',w=3){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke();}}
function path(fill,points,stroke='#392a4d'){g.beginPath();points(g);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=3;g.lineJoin='round';g.stroke();}
function originalHead(cx,cy,size,t,amp){
 g.save();g.translate(cx,cy);g.scale(size/220,size/220);
 const mint=$('character').value==='mika',hair=mint?'#66c9bb':'#9781dc',shadow=mint?'#3c928d':'#6851af',eye=mint?'#247f80':'#6548b6',ribbon=mint?'#ffcc70':'#ee91ba';
 g.translate(0,Math.sin(t*3)*1.3);
 ellipse(-73,43,27,50,shadow);ellipse(73,43,27,50,shadow);ellipse(0,-8,88,91,hair);
 ellipse(-75,12,15,20,'#ffdfd0');ellipse(75,12,15,20,'#ffdfd0');ellipse(0,15,77,72,'#ffe4d5');
 path(hair,p=>{p.moveTo(-85,7);p.quadraticCurveTo(-110,-85,-29,-94);p.quadraticCurveTo(54,-112,85,-37);p.lineTo(83,19);p.quadraticCurveTo(53,1,39,-42);p.quadraticCurveTo(17,-5,-22,-20);p.lineTo(-12,-43);p.quadraticCurveTo(-44,-5,-85,7);});
 path(shadow,p=>{p.moveTo(-79,-7);p.quadraticCurveTo(-93,37,-64,65);p.lineTo(-52,26);p.lineTo(-58,-17);});
 path(hair,p=>{p.moveTo(77,-9);p.quadraticCurveTo(96,40,64,65);p.lineTo(56,22);p.lineTo(60,-18);});
 path(ribbon,p=>{p.moveTo(0,-78);p.quadraticCurveTo(-52,-115,-48,-69);p.quadraticCurveTo(-39,-51,0,-73);p.quadraticCurveTo(48,-113,48,-68);p.quadraticCurveTo(39,-51,0,-78);});
 ellipse(0,-76,10,9,'#fff0ad');
 let blink=shouldBlink(t);
 for(let x of [-31,31]){if(blink){g.beginPath();g.moveTo(x-15,9);g.quadraticCurveTo(x,19,x+15,9);g.lineWidth=4;g.strokeStyle='#392a4d';g.stroke();}else{ellipse(x,12,18,24,'white');ellipse(x,16,13,19,eye);ellipse(x,17,7,12,'#312347',null);ellipse(x-5,7,5,7,'white',null);ellipse(x+6,22,3,3,'white',null);}}
 ellipse(-50,41,12,6,'#f3a2a9',null);ellipse(50,41,12,6,'#f3a2a9',null);
 if(amp>.12){ellipse(0,49,11+amp*6,5+amp*13,'#71394d');ellipse(0,54+amp*4,8,3+amp*3,'#f78c9e',null);}else{g.beginPath();g.moveTo(-9,48);g.quadraticCurveTo(0,56,9,48);g.lineWidth=3;g.strokeStyle='#71394d';g.stroke();}
 g.restore();
}

// Original, independently animated transparent chibi drawings.
const avatars={
 honey:{hair:'#e6cba1',shade:'#b89a78',shine:'#fff0ce',eye:'#99735c',accent:'#69514a',kind:'maid'},
 momo:{hair:'#efa3bc',shade:'#c67399',shine:'#ffdce9',eye:'#b85886',accent:'#ffdfa7',kind:'twins'},
 yuki:{hair:'#dce2f5',shade:'#929fc8',shine:'#f9fbff',eye:'#729bc9',accent:'#a3c6ef',kind:'cat'},
 cocoa:{hair:'#ad806c',shade:'#755246',shine:'#d6ae92',eye:'#93604c',accent:'#f6c7b5',kind:'dog'},
 sora:{hair:'#a2c9e8',shade:'#6c95bc',shine:'#e4f5ff',eye:'#5489b4',accent:'#f8bfd5',kind:'bunny'},
 hana:{hair:'#555163',shade:'#312d41',shine:'#898399',eye:'#ad698b',accent:'#f4a1b7',kind:'flower'}
};
function stroke(color,width,fn){g.beginPath();fn(g);g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.stroke();}
function shape(color,fn,edge='#52434d',width=2.5){g.beginPath();fn(g);g.closePath();g.fillStyle=color;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=width;g.lineJoin='round';g.stroke();}}
function shouldBlink(t){return $('blink').checked&&t>0&&((t+0.6)%3.9>3.72);}
function bow(x,y,color,s=1){g.save();g.translate(x,y);g.scale(s,s);shape(color,p=>{p.moveTo(0,0);p.quadraticCurveTo(-31,-24,-33,-2);p.quadraticCurveTo(-34,20,0,5);p.quadraticCurveTo(32,21,33,-2);p.quadraticCurveTo(30,-24,0,0);});ellipse(0,1,8,8,color,'#52434d',2);g.restore();}
function sparkle(x,y,s,color){shape(color,p=>{p.moveTo(x,y-s);p.quadraticCurveTo(x+2,y-2,x+s,y);p.quadraticCurveTo(x+2,y+2,x,y+s);p.quadraticCurveTo(x-2,y+2,x-s,y);p.quadraticCurveTo(x-2,y-2,x,y-s);},null);}
function modernHead(cx,cy,size,t,amp,p){
 const edge='#51434d',skin='#fff0e6',emotion=$('emotion').value;
 g.save();g.translate(cx,cy);g.scale(size/220,size/220);
 // Back hair: different shapes rather than flat photo cutouts.
 for(const d of [-1,1]){g.save();g.translate(d*(p.kind==='twins'?80:66),18);g.rotate(d*-.16);ellipse(0,15,p.kind==='twins'?25:24,p.kind==='twins'?57:60,p.shade,edge,2.5);ellipse(d*-3,8,18,47,p.hair,null);g.restore();}
 if(p.kind==='cat')for(const d of [-1,1]){shape(p.hair,q=>{q.moveTo(d*37,-54);q.quadraticCurveTo(d*51,-103,d*78,-108);q.quadraticCurveTo(d*89,-91,d*85,-46);},edge);shape('#efb5c6',q=>{q.moveTo(d*54,-60);q.lineTo(d*75,-93);q.lineTo(d*76,-54);},null);}
 if(p.kind==='bunny')for(const d of [-1,1]){g.save();g.translate(d*35,-69);g.rotate(d*.25);ellipse(0,-22,14,33,p.hair,edge,2.5);ellipse(0,-23,7,25,'#f6cad7',null);g.restore();}
 ellipse(0,-12,83,76,p.hair,edge,2.6);
 ellipse(-70,14,13,16,skin,edge,2);ellipse(70,14,13,16,skin,edge,2);
 ellipse(0,15,72,64,skin,edge,2.5);
 // Bangs with side-swept fringe and separate highlight locks.
 shape(p.hair,q=>{q.moveTo(-80,-9);q.bezierCurveTo(-95,-84,-33,-96,4,-87);q.bezierCurveTo(62,-99,90,-66,78,10);q.quadraticCurveTo(60,1,47,-32);q.quadraticCurveTo(33,-3,15,8);q.quadraticCurveTo(20,-10,9,-30);q.quadraticCurveTo(-6,9,-26,5);q.quadraticCurveTo(-15,-8,-23,-30);q.quadraticCurveTo(-42,-3,-80,-9);},edge);
 for(const d of [-1,1])shape(p.hair,q=>{q.moveTo(d*67,-29);q.quadraticCurveTo(d*86,20,d*64,59);q.quadraticCurveTo(d*47,28,d*54,-8);},edge);
 stroke(p.shine,5,q=>{q.moveTo(-55,-51);q.quadraticCurveTo(-27,-73,3,-68);});
 stroke(p.shine,3,q=>{q.moveTo(17,-67);q.quadraticCurveTo(40,-62,53,-44);});
 if(p.kind==='maid'){
  for(let i=0;i<7;i++){let angle=(-150+i*20)*Math.PI/180;g.save();g.translate(Math.cos(angle)*70,Math.sin(angle)*70-10);g.rotate(angle+Math.PI/2);ellipse(0,0,14,9,'#fffdf6',edge,1.8);g.restore();}
  for(const d of [-1,1])shape(p.accent,q=>{q.moveTo(d*31,-75);q.quadraticCurveTo(d*64,-111,d*73,-64);q.quadraticCurveTo(d*52,-52,d*31,-75);},edge);
 }else if(p.kind==='dog'){for(const d of [-1,1]){g.save();g.translate(d*69,-43);g.rotate(d*-.32);ellipse(0,9,21,34,p.shade,edge,2.5);ellipse(d*-3,3,10,17,p.hair,null);g.restore();}bow(0,-80,p.accent,.7);}
 else if(p.kind==='twins'){bow(-76,-31,p.accent,.65);bow(76,-31,p.accent,.65);}
 else if(p.kind==='flower'){for(let i=0;i<5;i++){let a=i*2*Math.PI/5;ellipse(57+Math.cos(a)*11,-55+Math.sin(a)*11,8,8,p.accent,edge,1.4);}ellipse(57,-55,6,6,'#ffdf8e',edge,1.3);}
 else bow(0,-78,p.accent,.7);
 // Eyes: synchronized blinking, selectable expressions, soft gradients.
 const blink=shouldBlink(t);
 for(const x of [-29,29]){
  if(blink||emotion==='happy'||(emotion==='wink'&&x<0)){
    stroke(edge,3.5,q=>{q.moveTo(x-14,16);q.quadraticCurveTo(x,emotion==='happy'?3:22,x+14,16);});
  }else{
    ellipse(x,13,17,23,'#fffdfb',edge,2);
    let grd=g.createLinearGradient(x,0,x,34);grd.addColorStop(0,'#443746');grd.addColorStop(1,p.eye);
    ellipse(x,15,12.5,19,grd,null);ellipse(x,15,6,12,'#332b3b',null);
    ellipse(x-4,5,5.5,7.5,'white',null);ellipse(x+5,25,3,3,'#fff7ed',null);
    stroke(edge,3,q=>{q.moveTo(x-18,3);q.quadraticCurveTo(x,-13,x+18,3);});
    stroke(edge,2,q=>{q.moveTo(x-14,-1);q.lineTo(x-20,-5);});
  }
 }
 for(const x of [-49,49]){ellipse(x,37,12,5.5,'#f4b4bf',null);stroke('#e995a8',1.4,q=>{q.moveTo(x-5,34);q.lineTo(x-7,38);q.moveTo(x+1,34);q.lineTo(x-1,38);});}
 if(emotion==='shy')for(const x of [-46,46])ellipse(x,38,17,9,'#f5c3ce',null);
 if(amp>.075||emotion==='surprised'){
   let v=Math.max(emotion==='surprised'?.32:.08,amp);ellipse(0,44,7+v*7,4+v*12,'#70404a',edge,1.6);
   ellipse(0,47+v*2,5+v*3,2+v*3,'#ee96a8',null);
 }else stroke('#80525e',2.5,q=>{q.moveTo(-9,44);q.quadraticCurveTo(-4,50,0,46);q.quadraticCurveTo(4,50,9,44);});
 if($('effects').checked&&amp>.24){sparkle(-91,-24,8,'#ffe4a1');sparkle(91,-9,6,'#fff5cf');}
 g.restore();
}
function head(cx,cy,size,t,amp){
 const key=$('character').value,active=mode!=='idle';
 let intensity=Number($('motion').value)/100;
 amp=active?Math.min(1,amp*Number($('mouth').value)/100):0;
 const tt=active?t:0;
 g.save();g.translate(cx,cy+(active&&$('bounce').checked?-amp*size*.035*intensity+Math.sin(tt*4)*size*.006*intensity:0));
 if($('tilt').checked&&active)g.rotate(Math.sin(tt*2.7)*.045*intensity);
 if($('mirror').checked)g.scale(-1,1);
 if(key==='luna'||key==='mika')originalHead(0,0,size,tt,amp);
 else modernHead(0,0,size,tt,amp,avatars[key]||avatars.honey);
 g.restore();
}
function currentTime(){return mode==='timeline'?Math.max(0,performance.now()/1000-start):a.currentTime||0;}
function total(){return Math.max(result?.duration||0,videoURL&&Number.isFinite(v.duration)?v.duration:0);}
function draw(t=0){
 let W=c.width,H=c.height;let grad=g.createLinearGradient(0,0,W,H);grad.addColorStop(0,'#eafaf5');grad.addColorStop(1,'#bcefe5');g.fillStyle=grad;g.fillRect(0,0,W,H);
 if(videoURL&&v.readyState>=2){let scale=Math.min(W/v.videoWidth,H/v.videoHeight);let w=v.videoWidth*scale,h=v.videoHeight*scale;g.fillStyle='#111';g.fillRect(0,0,W,H);g.drawImage(v,(W-w)/2,(H-h)/2,w,h);}
 let sz=H*Number($('size').value)/100,position=$('position').value,x=position==='left'?sz*.55+18:position==='right'?W-sz*.55-18:W/2;
 head(x+W*Number($('offsetX').value)/100,H-sz*.53-12+H*Number($('offsetY').value)/100,sz,t,mode==='idle'?0:amplitude(t));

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
