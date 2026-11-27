// SPDX-License-Identifier: GPL-3.0-or-later
const $=id=>document.getElementById(id);
const c=$('stage'),g=c.getContext('2d'),a=$('audio'),v=$('video');
const CDN='https://cdn.jsdelivr.net/npm/@spelling-creator/spellophone@0.2.1/';
let engine,encodeWav,result,script='',audioURL,videoURL,recording=false,busy=false,mode='idle',start=0,frame=0,words=[];
const presets={cute:[85,155,30,'f3'],soft:[73,145,42,'f2'],classic:[92,170,12,'f3']};
function status(s){$('status').textContent=s;}
function buttons(){for(const id of ['wav','mp3','preview','export'])$(id).disabled=busy||!result||recording;$('generate').disabled=busy||recording;$('upload').disabled=recording;$('stop').disabled=mode==='idle'&&!recording;for(const id of ['character','position','size','captions'])$(id).disabled=recording;}
for(const id of ['pitch','speed','range','size'])$(id).oninput=()=>{$(id+'Out').value=$(id).value;draw(currentTime());};
$('preset').onchange=()=>{let p=presets[$('preset').value];for(const [i,id] of ['pitch','speed','range'].entries()){$(id).value=p[i];$(id).oninput();}};
$('sample').onclick=()=>{$('script').value="I've used Agar.io as an example to demonstrate the installation process. You can follow the same steps with any compatible IPA file. Always download IPA files from trusted sources. Avoid harmful files from unknown websites. If you found this tutorial helpful, don't forget to like the video and subscribe to the channel.";};
for(const id of ['character','position','captions'])$(id).onchange=()=>draw(currentTime());
function download(blob,name){let u=URL.createObjectURL(blob),el=document.createElement('a');el.href=u;el.download=name;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
function wav(){return new Blob([encodeWav(result.samples,result.sampleRate)],{type:'audio/wav'});}
function amplitude(t){if(!result||t<0||t>=result.duration)return 0;let i=Math.floor(t*result.sampleRate),n=Math.floor(result.sampleRate*.045),sum=0,count=0;for(let k=i;k<Math.min(i+n,result.samples.length);k+=4){let x=result.samples[k]/32768;sum+=x*x;count++;}return Math.min(1,Math.sqrt(sum/Math.max(1,count))*8);}
function ellipse(x,y,rx,ry,fill,stroke='#392a4d',w=3){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke();}}
function path(fill,points,stroke='#392a4d'){g.beginPath();points(g);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=3;g.lineJoin='round';g.stroke();}
function head(cx,cy,size,t,amp){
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
 let blink=t%4.2>4.01;
 for(let x of [-31,31]){if(blink){g.beginPath();g.moveTo(x-15,9);g.quadraticCurveTo(x,19,x+15,9);g.lineWidth=4;g.strokeStyle='#392a4d';g.stroke();}else{ellipse(x,12,18,24,'white');ellipse(x,16,13,19,eye);ellipse(x,17,7,12,'#312347',null);ellipse(x-5,7,5,7,'white',null);ellipse(x+6,22,3,3,'white',null);}}
 ellipse(-50,41,12,6,'#f3a2a9',null);ellipse(50,41,12,6,'#f3a2a9',null);
 if(amp>.12){ellipse(0,49,11+amp*6,5+amp*13,'#71394d');ellipse(0,54+amp*4,8,3+amp*3,'#f78c9e',null);}else{g.beginPath();g.moveTo(-9,48);g.quadraticCurveTo(0,56,9,48);g.lineWidth=3;g.strokeStyle='#71394d';g.stroke();}
 g.restore();
}
function currentTime(){return mode==='timeline'?Math.max(0,performance.now()/1000-start):a.currentTime||0;}
function total(){return Math.max(result?.duration||0,videoURL&&Number.isFinite(v.duration)?v.duration:0);}
function draw(t=0){
 let W=c.width,H=c.height;let grad=g.createLinearGradient(0,0,W,H);grad.addColorStop(0,'#241e3c');grad.addColorStop(1,'#65529a');g.fillStyle=grad;g.fillRect(0,0,W,H);
 if(videoURL&&v.readyState>=2){let scale=Math.min(W/v.videoWidth,H/v.videoHeight);let w=v.videoWidth*scale,h=v.videoHeight*scale;g.fillStyle='#111';g.fillRect(0,0,W,H);g.drawImage(v,(W-w)/2,(H-h)/2,w,h);}
 let sz=H*Number($('size').value)/100,position=$('position').value,x=position==='left'?sz*.55+18:position==='right'?W-sz*.55-18:W/2;
 head(x,H-sz*.53-12,sz,t,mode==='idle'?0:amplitude(t));
 if($('captions').checked&&mode!=='idle'&&words.length&&t<result.duration){let lo=0,hi=words.length-1;while(lo<hi){let m=Math.ceil((lo+hi)/2);if(words[m].time<=t)lo=m;else hi=m-1;}let word=words[lo];if(t>=word.time&&t-word.time<1.1){g.font='bold '+Math.round(H*.045)+'px system-ui';g.textAlign='center';g.textBaseline='middle';let text=word.text,width=Math.min(W-30,g.measureText(text).width+42);g.fillStyle='#111c';g.fillRect((W-width)/2,H*.82,width,H*.07);g.fillStyle='white';g.fillText(text,W/2,H*.855,W-50);}}
}
function tick(){frame=requestAnimationFrame(tick);let t=currentTime();draw(t);if(mode==='timeline'&&t>=total()){stop();}if(recording)$('recordProgress').value=Math.min(1,t/Math.max(.1,total()));}
function stop(){if(recording){finishRecording?.();return;}a.pause();v.pause();mode='idle';cancelAnimationFrame(frame);draw();buttons();}
$('stop').onclick=stop;
$('upload').onchange=()=>{stop();if(videoURL)URL.revokeObjectURL(videoURL);videoURL=null;v.removeAttribute('src');let file=$('upload').files[0];if(file){videoURL=URL.createObjectURL(file);v.src=videoURL;}else{v.load();c.width=1280;c.height=720;draw();}};
v.onloadeddata=()=>{let scale=Math.min(1,1280/Math.max(v.videoWidth,v.videoHeight));c.width=Math.max(2,Math.floor(v.videoWidth*scale/2)*2);c.height=Math.max(2,Math.floor(v.videoHeight*scale/2)*2);c.style.aspectRatio=c.width+'/'+c.height;draw();};
v.onerror=()=>status('The selected video cannot be decoded by this browser.');
$('generate').onclick=async()=>{if(busy||recording)return;let text=$('script').value.trim();if(!text)return status('Enter your English script.');if(text.length>20000)return status('Use no more than 20,000 characters per take.');stop();busy=true;buttons();try{if(!engine){status('Loading the lightweight eSpeak speech engine…');let lib=await import(CDN+'dist/browser.js');encodeWav=lib.encodeWav;engine=await lib.createEspeak({cdn:'jsdelivr'});}status('Generating your English anime voice…');await new Promise(r=>setTimeout(r,20));let voice=$('accent').value+'+'+presets[$('preset').value][3];await engine.loadVoice(voice);let out=engine.synthesize(text,{rate:Number($('speed').value),pitch:Number($('pitch').value),range:Number($('range').value),volume:100});if(!out.samples.length)throw Error('No audio returned');result=out;script=text;words=out.events.filter(e=>e.type==='word'&&e.length>0).map(e=>({time:e.audioPosition/1000,text:script.slice(e.textPosition-1,e.textPosition-1+e.length)})).sort((x,y)=>x.time-y.time);if(audioURL)URL.revokeObjectURL(audioURL);audioURL=URL.createObjectURL(wav());a.src=audioURL;a.hidden=false;status('Ready · '+out.duration.toFixed(1)+' seconds · '+voice);draw();}catch(e){status('Voice generation failed: '+e.message);}finally{busy=false;buttons();}};
a.onplay=()=>{if(recording||mode==='timeline')return;mode='audio';cancelAnimationFrame(frame);tick();buttons();};a.onpause=()=>{if(mode==='audio')stop();};a.onended=()=>{if(mode==='audio')stop();};
$('preview').onclick=async()=>{stop();mode='timeline';a.currentTime=0;if(videoURL)v.currentTime=0;start=performance.now()/1000;try{await Promise.all([a.play(),videoURL?v.play():Promise.resolve()]);tick();buttons();}catch(e){stop();status('Playback failed: '+e.message);}};
$('wav').onclick=()=>download(wav(),'anime-voice.wav');
$('mp3').onclick=async()=>{busy=true;buttons();try{status('Encoding MP3…');const lib=await import('https://cdn.jsdelivr.net/npm/wasm-media-encoders@0.7.0/+esm');const enc=await lib.createMp3Encoder();enc.configure({sampleRate:result.sampleRate,channels:1,bitrate:64});const pcm=Float32Array.from(result.samples,x=>x/32768),parts=[];for(let i=0;i<pcm.length;i+=16384){parts.push(enc.encode([pcm.subarray(i,i+16384)]).slice());}parts.push(enc.finalize().slice());download(new Blob(parts,{type:'audio/mpeg'}),'anime-voice.mp3');status('MP3 ready.');}catch(e){status('MP3 unavailable: '+e.message+' · WAV is still available.');}finally{busy=false;buttons();}};
let finishRecording;
$('export').onclick=async()=>{if(recording||busy||!result)return;stop();if(!c.captureStream||!window.MediaRecorder)return status('Video export is not supported in this browser.');let mime=['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!mime)return status('No supported video encoder.');let ac,stream,rec,source,raf,timer,parts=[],cancelled=false,finished=false;recording=true;buttons();$('recordProgress').hidden=false;$('recordProgress').value=0;
 const cleanup=()=>{cancelAnimationFrame(raf);clearTimeout(timer);try{source?.stop();}catch{}v.pause();stream?.getTracks().forEach(t=>t.stop());ac?.close().catch(()=>{});recording=false;mode='idle';finishRecording=null;$('recordProgress').hidden=true;buttons();draw();};
 try{ac=new (window.AudioContext||window.webkitAudioContext)();await ac.resume();let buf=ac.createBuffer(1,result.samples.length,result.sampleRate);buf.copyToChannel(Float32Array.from(result.samples,x=>x/32768),0);source=ac.createBufferSource();source.buffer=buf;let dest=ac.createMediaStreamDestination();source.connect(dest);stream=c.captureStream(30);for(let tr of dest.stream.getAudioTracks())stream.addTrack(tr);rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:3500000});rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};rec.onerror=e=>{cancelled=true;status('Recording failed: '+(e.error?.message||'encoder error'));cleanup();};rec.onstop=()=>{if(!cancelled&&parts.length){const type=rec.mimeType||mime;download(new Blob(parts,{type}),type.includes('mp4')?'anime-video.mp4':'anime-video.webm');status('Video exported.');}cleanup();};finishRecording=()=>{if(finished)return;finished=true;cancelled=true;status('Video export cancelled.');if(rec.state!=='inactive')rec.stop();else cleanup();};if(videoURL){v.currentTime=0;await v.play();}mode='timeline';start=performance.now()/1000;draw(0);rec.start(500);source.start();let duration=total();let render=()=>{let t=Math.min(duration,Math.max(0,performance.now()/1000-start));draw(t);$('recordProgress').value=t/duration;if(t<duration&&!finished)raf=requestAnimationFrame(render);};render();timer=setTimeout(()=>{if(!finished){finished=true;if(rec.state!=='inactive')rec.stop();}},duration*1000);status('Exporting video in real time. Keep this tab open.');}catch(e){cancelled=true;status('Video export failed: '+e.message);if(rec&&rec.state!=='inactive')rec.stop();else cleanup();}};
draw();buttons();
